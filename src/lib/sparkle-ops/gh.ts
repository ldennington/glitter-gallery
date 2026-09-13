import { execFileSync } from "node:child_process";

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

  return execFileSync("gh", args, {
    cwd: options?.cwd,
    encoding: "utf8",
    env,
    stdio: ["pipe", "pipe", "pipe"],
  });
}
