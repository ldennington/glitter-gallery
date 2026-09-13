import { Agent, CursorAgentError, type AgentOptions } from "@cursor/sdk";
import {
  branchNameForIncident,
  getCursorApiKey,
  getModelId,
  getRepoRoot,
  getRepoUrl,
  getSparkleOpsRuntime,
} from "./config";
import { parseArtifact } from "./artifacts";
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
          ...(options.readOnly ? { mode: "plan" } : {}),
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

  const run = await agent.send(options.prompt);
  console.log(
    `[sparkle-ops] stage=${options.stage} agentId=${agent.agentId} runId=${run.id}`
  );

  let resultText = "";

  if (run.supports("stream")) {
    for await (const event of run.stream()) {
      if (event.type === "assistant") {
        for (const block of event.message.content) {
          if (block.type === "text") {
            resultText += block.text;
          }
        }
      }
    }
  }

  const result = await run.wait();

  if (result.status === "error") {
    throw new Error(
      `Stage ${options.stage} run failed (${run.id}): ${result.error?.message ?? "unknown"}`
    );
  }

  resultText = resultText || result.result || "";

  let artifact: unknown = null;
  if (options.stage !== "verify") {
    artifact = parseArtifact(options.stage, resultText);
  }

  const prUrl = result.git?.branches?.find((branch) => branch.prUrl)?.prUrl;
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
    resultText,
    artifact,
  };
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
