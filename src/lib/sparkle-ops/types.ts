export const STAGE_ORDER = [
  "triage",
  "reproduce",
  "fix",
  "verify",
  "policy",
  "pr",
] as const;

export type StageName = (typeof STAGE_ORDER)[number];

export function sortStagesByPipeline<T extends { stage: StageName }>(
  stages: T[]
): T[] {
  return [...stages].sort(
    (a, b) => STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage)
  );
}

export type StageStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "skipped";

export type IncidentStatus =
  | "open"
  | "running"
  | "needs_human"
  | "resolved"
  | "failed";

export type SparkleOpsRuntime = "local" | "cloud";

export interface AlertPayload {
  alertId: string;
  service: string;
  severity: string;
  summary: string;
  labels?: Record<string, string>;
}

export interface TriageArtifact {
  diagnosis: string;
  suspectedFiles: string[];
  blastRadius: "low" | "medium" | "high";
  severity: string;
}

export interface ReproduceArtifact {
  testPath: string;
  failingAssertion: string;
}

export interface FixArtifact {
  branch: string;
  summary: string;
  filesChanged: string[];
}

export interface VerifyArtifact {
  verify: {
    test: boolean;
    lint: boolean;
    build: boolean;
    logs?: string;
  };
}

export interface PolicyArtifact {
  verdict: {
    allowAutoPR: boolean;
    reasons: string[];
  };
}

export interface PrArtifact {
  prUrl: string;
  title: string;
  autoMergeEnabled?: boolean;
  merged?: boolean;
  mergeDetail?: string;
}

export type StageArtifact =
  | TriageArtifact
  | ReproduceArtifact
  | FixArtifact
  | VerifyArtifact
  | PolicyArtifact
  | PrArtifact;

export interface IncidentView {
  id: string;
  alertId: string;
  service: string;
  severity: string;
  summary: string;
  labels: Record<string, string> | null;
  status: IncidentStatus;
  branchName: string | null;
  prUrl: string | null;
  createdAt: string;
  updatedAt: string;
  stages: StageView[];
}

export interface StageView {
  id: string;
  stage: StageName;
  status: StageStatus;
  attempt: number;
  agentId: string | null;
  runId: string | null;
  artifactJson: unknown;
  error: string | null;
  claimedAt: string | null;
  completedAt: string | null;
}
