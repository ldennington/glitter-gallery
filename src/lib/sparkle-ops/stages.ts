import { execSync } from "node:child_process";
import {
  autoMergeEnabled,
  branchNameForIncident,
  getRepoRoot,
  getSparkleOpsRuntime,
  maxFixRetries,
  prTitleForIncident,
} from "./config";
import {
  enablePrAutoMerge,
  ensureRemoteBranchFromMain,
  execGh,
  ghAvailable,
} from "./gh";
import {
  completeStage,
  ensureIncidentBranch,
  failStage,
  getIncident,
  getStageArtifact,
  markStageRunningMeta,
  requeueFixStage,
  requeueStage,
  setIncidentBranch,
  setIncidentPrUrl,
  setIncidentStatus,
} from "./queue";
import { evaluateHeuristicPolicy } from "./policy";
import {
  fixPrompt,
  policyPrompt,
  prPrompt,
  reproducePrompt,
  triagePrompt,
} from "./prompts";
import {
  isCursorStartupError,
  runStageAgent,
  startupErrorMessage,
} from "./agent-factory";
import { runVerification } from "./verify";
import type {
  FixArtifact,
  PolicyArtifact,
  PrArtifact,
  ReproduceArtifact,
  StageName,
  TriageArtifact,
} from "./types";

async function checkoutBranch(branchName: string): Promise<void> {
  const cwd = getRepoRoot();
  try {
    execSync(`git checkout -B ${branchName}`, { cwd, stdio: "pipe" });
  } catch {
    execSync(`git checkout ${branchName}`, { cwd, stdio: "pipe" });
  }
}

async function createLocalPr(
  branchName: string,
  title: string,
  body: string
): Promise<string> {
  if (!ghAvailable()) {
    throw new Error("GH_TOKEN or GITHUB_TOKEN required for local PR creation.");
  }

  execSync("git push -u origin HEAD", {
    cwd: getRepoRoot(),
    stdio: "pipe",
  });

  const output = execGh(
    [
      "pr",
      "create",
      "--base",
      "main",
      "--head",
      branchName,
      "--title",
      title,
      "--body",
      body,
    ],
    { cwd: getRepoRoot() }
  );

  const url = output.trim().split("\n").pop()?.trim();
  if (!url) {
    throw new Error("gh pr create did not return a PR URL.");
  }
  return url;
}

function gitWriteOptions(branchName: string): {
  startingRef: string;
  workOnCurrentBranch: boolean;
} {
  if (getSparkleOpsRuntime() !== "cloud") {
    return { startingRef: branchName, workOnCurrentBranch: true };
  }

  if (ensureRemoteBranchFromMain(branchName)) {
    return { startingRef: branchName, workOnCurrentBranch: true };
  }

  console.warn(
    `[sparkle-ops] remote branch ${branchName} is missing; starting cloud agent from main`
  );
  return { startingRef: "main", workOnCurrentBranch: false };
}

async function persistRunBranch(
  incidentId: string,
  gitBranch: string | undefined
): Promise<void> {
  if (gitBranch) {
    await setIncidentBranch(incidentId, gitBranch);
  }
}

function finalizePrArtifact(artifact: PrArtifact): PrArtifact {
  if (!autoMergeEnabled()) {
    return artifact;
  }

  const merge = enablePrAutoMerge(artifact.prUrl);
  return {
    ...artifact,
    autoMergeEnabled: merge.autoMergeEnabled,
    merged: merge.merged,
    mergeDetail: merge.detail,
  };
}

export async function executeStage(
  incidentId: string,
  stageId: string,
  stage: StageName
): Promise<void> {
  const incident = await getIncident(incidentId);
  if (!incident) {
    throw new Error(`Incident ${incidentId} not found.`);
  }

  const alert = {
    alertId: incident.alertId,
    service: incident.service,
    severity: incident.severity,
    summary: incident.summary,
    labels: incident.labels ?? undefined,
  };

  try {
    if (stage === "triage") {
      const run = await runStageAgent({
        stage,
        prompt: triagePrompt(alert),
        incidentId,
        readOnly: true,
      });
      await markStageRunningMeta(stageId, run.agentId, run.runId);
      await completeStage(stageId, run.artifact);
      return;
    }

    if (stage === "reproduce") {
      const triage = await getStageArtifact<TriageArtifact>(
        incidentId,
        "triage"
      );
      if (!triage) {
        throw new Error("Triage artifact missing.");
      }

      const branchName = await ensureIncidentBranch(incidentId);
      const git = gitWriteOptions(branchName);
      const run = await runStageAgent({
        stage,
        prompt: reproducePrompt(alert, triage),
        incidentId,
        startingRef: git.startingRef,
        workOnCurrentBranch: git.workOnCurrentBranch,
      });
      await markStageRunningMeta(stageId, run.agentId, run.runId);
      await persistRunBranch(incidentId, run.gitBranch);
      await completeStage(stageId, run.artifact);
      return;
    }

    if (stage === "fix") {
      const triage = await getStageArtifact<TriageArtifact>(
        incidentId,
        "triage"
      );
      const reproduce = await getStageArtifact<ReproduceArtifact>(
        incidentId,
        "reproduce"
      );
      if (!triage || !reproduce) {
        throw new Error("Missing triage or reproduce artifacts.");
      }

      const branchName = await ensureIncidentBranch(incidentId);
      if (getSparkleOpsRuntime() === "local") {
        checkoutBranch(branchName);
      }

      const verifyStage = incident.stages.find((s) => s.stage === "verify");
      const verifyLogs =
        verifyStage?.artifactJson &&
        typeof verifyStage.artifactJson === "object" &&
        "verify" in (verifyStage.artifactJson as object)
          ? JSON.stringify(verifyStage.artifactJson)
          : undefined;

      const git = gitWriteOptions(branchName);
      const run = await runStageAgent({
        stage,
        prompt: fixPrompt(
          alert,
          triage,
          reproduce,
          branchName,
          verifyLogs
        ),
        incidentId,
        startingRef: git.startingRef,
        workOnCurrentBranch: git.workOnCurrentBranch,
      });
      await markStageRunningMeta(stageId, run.agentId, run.runId);
      const artifact = run.artifact as FixArtifact;
      await persistRunBranch(incidentId, run.gitBranch ?? artifact.branch);
      await completeStage(stageId, artifact);
      return;
    }

    if (stage === "verify") {
      const branchName =
        incident.branchName ?? branchNameForIncident(incidentId);
      if (getSparkleOpsRuntime() === "local") {
        checkoutBranch(branchName);
      }

      const verify = runVerification();
      await completeStage(stageId, { verify: verify.verify });

      if (!verify.ok) {
        const fixStage = incident.stages.find((s) => s.stage === "fix");
        const fixAttempts = fixStage?.attempt ?? 1;

        if (fixAttempts <= maxFixRetries()) {
          await requeueFixStage(
            incidentId,
            "Verification failed.",
            verify.logs
          );
          await requeueStage(stageId);
          return;
        }

        await setIncidentStatus(incidentId, "needs_human");
        await failStage(stageId, verify.logs);
        return;
      }
      return;
    }

    if (stage === "policy") {
      const branchName =
        incident.branchName ?? branchNameForIncident(incidentId);
      if (getSparkleOpsRuntime() === "local") {
        checkoutBranch(branchName);
      }

      const heuristic = evaluateHeuristicPolicy();
      const run = await runStageAgent({
        stage,
        prompt: policyPrompt(heuristic.changedFiles, heuristic.reasons),
        incidentId,
        readOnly: true,
      });
      await markStageRunningMeta(stageId, run.agentId, run.runId);

      const policy = run.artifact as PolicyArtifact;
      const allow = heuristic.allow && policy.verdict.allowAutoPR;

      if (!allow) {
        const reasons = [
          ...heuristic.reasons,
          ...policy.verdict.reasons,
        ];
        await completeStage(stageId, {
          verdict: { allowAutoPR: false, reasons },
        });
        await setIncidentStatus(incidentId, "needs_human");
        return;
      }

      await completeStage(stageId, policy);
      return;
    }

    if (stage === "pr") {
      const branchName =
        incident.branchName ?? branchNameForIncident(incidentId);
      const fix = await getStageArtifact<FixArtifact>(incidentId, "fix");
      if (!fix) {
        throw new Error("Fix artifact missing.");
      }

      const title = prTitleForIncident(incident);

      if (getSparkleOpsRuntime() === "cloud") {
        const git = gitWriteOptions(branchName);
        const run = await runStageAgent({
          stage,
          prompt: prPrompt(branchName, fix, true, title),
          incidentId,
          startingRef: git.startingRef,
          workOnCurrentBranch: git.workOnCurrentBranch,
          autoCreatePR: true,
          prTitle: title,
        });
        await markStageRunningMeta(stageId, run.agentId, run.runId);
        const artifact = finalizePrArtifact(run.artifact as PrArtifact);
        await completeStage(stageId, artifact);
        await setIncidentPrUrl(incidentId, artifact.prUrl);
        return;
      }

      if (getSparkleOpsRuntime() === "local") {
        checkoutBranch(branchName);
        const body = [
          "## Sparkle Ops incident fix",
          "",
          `- Branch: \`${branchName}\``,
          `- Alert: ${incident.alertId}`,
          `- Service: ${incident.service}`,
          "",
          fix.summary,
        ].join("\n");
        const prUrl = await createLocalPr(branchName, title, body);
        const artifact = finalizePrArtifact({ prUrl, title });
        await completeStage(stageId, artifact);
        await setIncidentPrUrl(incidentId, artifact.prUrl);
      }
      return;
    }

    throw new Error(`Unknown stage: ${stage}`);
  } catch (error) {
    const message = isCursorStartupError(error)
      ? startupErrorMessage(error)
      : startupErrorMessage(error);
    await failStage(stageId, message);
    await setIncidentStatus(incidentId, "failed");
    throw error;
  }
}
