import { execSync } from "node:child_process";
import { getRepoRoot } from "./config";
import type { VerifyArtifact } from "./types";

export interface VerifyResult extends VerifyArtifact {
  ok: boolean;
  logs: string;
}

function runCommand(command: string): { ok: boolean; output: string } {
  try {
    const output = execSync(command, {
      cwd: getRepoRoot(),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { ok: true, output };
  } catch (error) {
    const err = error as {
      stdout?: string;
      stderr?: string;
      message?: string;
    };
    const output = [err.stdout, err.stderr, err.message]
      .filter(Boolean)
      .join("\n");
    return { ok: false, output };
  }
}

export function runVerification(): VerifyResult {
  const sections: string[] = [];
  const test = runCommand("npm test -- --runInBand");
  sections.push(`$ npm test\n${test.output}`);
  if (!test.ok) {
    return {
      ok: false,
      logs: sections.join("\n\n"),
      verify: { test: false, lint: false, build: false, logs: sections.join("\n\n") },
    };
  }

  const lint = runCommand("npm run lint");
  sections.push(`$ npm run lint\n${lint.output}`);
  if (!lint.ok) {
    return {
      ok: false,
      logs: sections.join("\n\n"),
      verify: { test: true, lint: false, build: false, logs: sections.join("\n\n") },
    };
  }

  const build = runCommand("npm run build");
  sections.push(`$ npm run build\n${build.output}`);
  if (!build.ok) {
    return {
      ok: false,
      logs: sections.join("\n\n"),
      verify: {
        test: true,
        lint: true,
        build: false,
        logs: sections.join("\n\n"),
      },
    };
  }

  const logs = sections.join("\n\n");
  return {
    ok: true,
    logs,
    verify: { test: true, lint: true, build: true, logs },
  };
}
