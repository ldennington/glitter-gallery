import { execFileSync } from "node:child_process";
import { getRepoRoot, githubRepoSlug } from "./config";

function ghEnvWithoutTokens(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.GH_TOKEN;
  delete env.GITHUB_TOKEN;
  return env;
}

function hasGhCliAuth(): boolean {
  try {
    execFileSync("gh", ["auth", "status"], {
      env: ghEnvWithoutTokens(),
      stdio: "pipe",
    });
    return true;
  } catch {
    return false;
  }
}

export function ghAvailable(): boolean {
  return hasGhCliAuth() || Boolean(process.env.GH_TOKEN || process.env.GITHUB_TOKEN);
}

export function execGh(
  args: string[],
  options?: { cwd?: string }
): string {
  if (!ghAvailable()) {
    throw new Error(
      "GH_TOKEN, GITHUB_TOKEN, or `gh auth login` required for GitHub CLI operations."
    );
  }

  // Prefer keyring/OAuth auth from `gh auth login`. Env tokens take precedence
  // in gh and may lack GraphQL scopes needed by `gh pr create`.
  const env = hasGhCliAuth() ? ghEnvWithoutTokens() : { ...process.env };

  try {
    return execFileSync("gh", args, {
      cwd: options?.cwd,
      encoding: "utf8",
      env,
      stdio: ["pipe", "pipe", "pipe"],
    });
  } catch (error) {
    throw new Error(ghCommandError(args, error));
  }
}

function ghCommandError(args: string[], error: unknown): string {
  const stderr =
    error && typeof error === "object" && "stderr" in error
      ? String((error as { stderr: Buffer | string }).stderr)
      : "";
  const stdout =
    error && typeof error === "object" && "stdout" in error
      ? String((error as { stdout: Buffer | string }).stdout)
      : "";
  const detail = (stderr || stdout || (error instanceof Error ? error.message : String(error))).trim();
  return `gh ${args.join(" ")} failed: ${detail}`;
}

export interface AutoMergeResult {
  autoMergeEnabled: boolean;
  merged: boolean;
  detail: string;
}

function adminMergeEnabled(): boolean {
  const value = process.env.SPARKLE_OPS_ADMIN_MERGE?.toLowerCase();
  return value !== "0" && value !== "false" && value !== "no";
}

export function enablePrAutoMerge(prUrl: string): AutoMergeResult {
  try {
    const detail = execGh(["pr", "merge", prUrl, "--rebase", "--auto"]).trim();
    return {
      autoMergeEnabled: true,
      merged: /merged/i.test(detail),
      detail: detail || "Auto-merge enabled.",
    };
  } catch (error) {
    if (!adminMergeEnabled()) {
      throw error;
    }

    const detail = execGh(["pr", "merge", prUrl, "--rebase", "--admin"]).trim();
    return {
      autoMergeEnabled: false,
      merged: true,
      detail:
        detail ||
        "Merged with admin bypass after GitHub review/status requirements blocked auto-merge.",
    };
  }
}

export function remoteBranchExists(branch: string): boolean {
  if (!ghAvailable()) {
    return false;
  }

  try {
    execGh([
      "api",
      `repos/${githubRepoSlug()}/git/ref/${encodeURIComponent(`heads/${branch}`)}`,
    ]);
    return true;
  } catch {
    return false;
  }
}

export function ensureRemoteBranchFromMain(branch: string): boolean {
  if (remoteBranchExists(branch)) {
    return true;
  }

  if (ghAvailable()) {
    try {
      const raw = execGh([
        "api",
        `repos/${githubRepoSlug()}/git/ref/heads/main`,
      ]);
      const parsed = JSON.parse(raw) as { object?: { sha?: string } };
      const sha = parsed.object?.sha;
      if (!sha) {
        throw new Error("main ref is missing a sha.");
      }

      execGh([
        "api",
        `repos/${githubRepoSlug()}/git/refs`,
        "-f",
        `ref=refs/heads/${branch}`,
        "-f",
        `sha=${sha}`,
      ]);
      console.log(`[sparkle-ops] created remote branch ${branch}`);
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      if (/already exists|Reference already exists|422/i.test(message)) {
        return true;
      }
    }
  }

  try {
    execFileSync(
      "git",
      ["push", "origin", `origin/main:refs/heads/${branch}`],
      {
        cwd: getRepoRoot(),
        stdio: "pipe",
      }
    );
    console.log(`[sparkle-ops] pushed remote branch ${branch}`);
    return true;
  } catch {
    return false;
  }
}
