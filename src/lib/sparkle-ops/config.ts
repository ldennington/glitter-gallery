import type { SparkleOpsRuntime } from "./types";

export function getSparkleOpsRuntime(): SparkleOpsRuntime {
  const value = process.env.SPARKLE_OPS_RUNTIME?.toLowerCase();
  return value === "cloud" ? "cloud" : "local";
}

export function getRepoRoot(): string {
  return process.env.SPARKLE_OPS_REPO_ROOT ?? process.cwd();
}

export function getRepoUrl(): string {
  return (
    process.env.SPARKLE_OPS_REPO_URL ??
    "https://github.com/ldennington/glitter-gallery"
  );
}

export function parseGithubRepoSlug(url: string): string {
  const cleaned = url.trim().replace(/\.git$/, "").replace(/\/$/, "");
  const match = cleaned.match(/github\.com[/:]([^/]+\/[^/]+)$/i);
  if (!match?.[1]) {
    throw new Error(`Cannot parse GitHub owner/repo from ${url}`);
  }
  return match[1];
}

export function githubRepoSlug(): string {
  return parseGithubRepoSlug(getRepoUrl());
}

export function getCursorApiKey(): string {
  const key = process.env.CURSOR_API_KEY?.trim();
  if (!key) {
    throw new Error("CURSOR_API_KEY is required for Sparkle Ops.");
  }
  return key;
}

export function getWebhookSecret(): string {
  return process.env.SPARKLE_OPS_WEBHOOK_SECRET ?? "sparkle-ops-dev-secret";
}

export function getModelId(): string {
  return process.env.SPARKLE_OPS_MODEL ?? "composer-2.5";
}

export function branchNameForIncident(incidentId: string): string {
  const shortId = incidentId.replace(/-/g, "").slice(0, 8);
  return `sparkle-ops/${shortId}`;
}

export function prTitleForIncident(input: {
  alertId: string;
  service: string;
  labels?: Record<string, string> | null;
}): string {
  const promo =
    typeof input.labels?.promo === "string"
      ? input.labels.promo.trim()
      : "";
  const subject = promo
    ? `${promo} ${input.service}`
    : `${input.service} ${input.alertId}`;
  return `ops: ${subject}`;
}

export function workerPollMs(): number {
  return Number(process.env.SPARKLE_OPS_POLL_MS ?? 3000);
}

export function maxFixRetries(): number {
  return Number(process.env.SPARKLE_OPS_MAX_FIX_RETRIES ?? 2);
}

export function autoMergeEnabled(): boolean {
  const value = process.env.SPARKLE_OPS_AUTO_MERGE?.toLowerCase();
  return value !== "0" && value !== "false" && value !== "no";
}

export function resolveRepoPath(relativePath: string): string {
  const root = getRepoRoot().replace(/\/$/, "");
  const child = relativePath.replace(/^\//, "");
  return `${root}/${child}`;
}
