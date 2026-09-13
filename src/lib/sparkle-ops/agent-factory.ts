import { Agent, CursorAgentError, type AgentOptions, type Run } from "@cursor/sdk";
import {
  branchNameForIncident,
  getCursorApiKey,
  getModelId,
  getRepoRoot,
  getRepoUrl,
  getSparkleOpsRuntime,
} from "./config";
import { parseArtifact } from "./artifacts";
import { jsonResultPrompt } from "./prompts";
import type { StageName } from "./types";

export interface RunStageOptions {
  stage: StageName;
  prompt: string;
  incidentId: string;
  startingRef?: string;
  workOnCurrentBranch?: boolean;
  autoCreatePR?: boolean;
  prTitle?: string;
  readOnly?: boolean;
}

export interface RunStageResult {
  agentId: string;
  runId: string;
  resultText: string;
  artifact: unknown;
  gitBranch?: string;
}

export async function runStageAgent(
  options: RunStageOptions
): Promise<RunStageResult> {
  const runtime = getSparkleOpsRuntime();
  const apiKey = getCursorApiKey();
  const model = { id: getModelId() };
  const branchName = branchNameForIncident(options.incidentId);

  const cloudBase = {
    repos: [
      {
        url: getRepoUrl(),
        startingRef: options.startingRef ?? "main",
      },
    ],
    metadata: {
      incident_id: options.incidentId,
      stage: options.stage,
    },
    workOnCurrentBranch: options.workOnCurrentBranch ?? false,
    autoCreatePR: options.autoCreatePR ?? false,
    skipReviewerRequest: true,
  };

  const createOptions: AgentOptions =
    runtime === "cloud"
      ? {
          apiKey,
          model,
          cloud: cloudBase,
          mode: options.readOnly ? "plan" : "agent",
        }
      : {
          apiKey,
          model,
          local: {
            cwd: getRepoRoot(),
            settingSources: [],
          },
          ...(options.readOnly
            ? { disallowedTools: ["edit", "delete"] }
            : {}),
        };

  await using agent = await Agent.create(createOptions);

  const run = await agent.send(options.prompt, { mode: "agent" });
  console.log(
    `[sparkle-ops] stage=${options.stage} agentId=${agent.agentId} runId=${run.id}`
  );

  const resultText = await waitForResultText(run);
  const result = await run.wait();

  if (result.status === "error") {
    throw new Error(
      `Stage ${options.stage} run failed (${run.id}): ${result.error?.message ?? "unknown"}`
    );
  }

  let finalText = result.result || resultText;
  let artifact: unknown = null;
  let gitInfo = result.git;
  const prUrl = gitInfo?.branches?.find((branch) => branch.prUrl)?.prUrl;

  if (options.stage !== "verify") {
    try {
      artifact = parseArtifact(options.stage, finalText);
    } catch (error) {
      if (options.autoCreatePR && prUrl) {
        artifact = {
          prUrl,
          title: options.prTitle ?? `ops: ${branchName}`,
        };
      } else {
        const followUp = await agent.send(jsonResultPrompt(options.stage), {
          mode: "agent",
        });
        console.log(
          `[sparkle-ops] stage=${options.stage} forcing result.result runId=${followUp.id}`
        );
        finalText = await waitForResultText(followUp);
        const followResult = await followUp.wait();
        if (followResult.status === "error") {
          throw error;
        }
        finalText = followResult.result || finalText;
        artifact = parseArtifact(options.stage, finalText);
        gitInfo = followResult.git ?? gitInfo;
      }
    }
  }

  const gitBranch = gitInfo?.branches?.find((branch) => branch.branch)?.branch;
  if (
    options.stage === "fix" &&
    gitBranch &&
    artifact &&
    typeof artifact === "object"
  ) {
    artifact = { ...artifact, branch: gitBranch };
  }

  if (options.autoCreatePR && prUrl) {
    artifact = {
      ...(typeof artifact === "object" && artifact ? artifact : {}),
      prUrl,
      title: options.prTitle ?? `ops: ${branchName}`,
    };
  }

  return {
    agentId: agent.agentId,
    runId: run.id,
    resultText: finalText,
    artifact,
    gitBranch,
  };
}

async function waitForResultText(run: Run): Promise<string> {
  let resultText = "";
  if (!run.supports("stream")) {
    return resultText;
  }

  for await (const event of run.stream()) {
    if (event.type === "assistant") {
      for (const block of event.message.content) {
        if (block.type === "text") {
          resultText += block.text;
        }
      }
    }
  }

  return resultText;
}

export function isCursorStartupError(error: unknown): boolean {
  return error instanceof CursorAgentError;
}

export function startupErrorMessage(error: unknown): string {
  if (error instanceof CursorAgentError) {
    return `${error.message} (retryable=${error.isRetryable})`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
