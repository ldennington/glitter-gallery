import { execSync } from "node:child_process";
import { getRepoRoot } from "./config";

const DENY_PATH_PREFIXES = [
  "prisma/schema.prisma",
  "src/app/api/auth",
  ".github/workflows/cd.yml",
];

const MAX_CHANGED_FILES = 12;

export interface HeuristicPolicyResult {
  allow: boolean;
  reasons: string[];
  changedFiles: string[];
}

export function evaluateHeuristicPolicy(
  baseRef = "main"
): HeuristicPolicyResult {
  const reasons: string[] = [];
  let changedFiles: string[] = [];

  try {
    const output = execSync(`git diff --name-only ${baseRef}...HEAD`, {
      cwd: getRepoRoot(),
      encoding: "utf8",
    });
    changedFiles = output
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    reasons.push("Unable to compute git diff for blast-radius review.");
    return { allow: false, reasons, changedFiles };
  }

  if (changedFiles.length === 0) {
    reasons.push("No changed files detected on branch.");
    return { allow: false, reasons, changedFiles };
  }

  if (changedFiles.length > MAX_CHANGED_FILES) {
    reasons.push(
      `Too many changed files (${changedFiles.length} > ${MAX_CHANGED_FILES}).`
    );
  }

  for (const file of changedFiles) {
    for (const prefix of DENY_PATH_PREFIXES) {
      if (file.startsWith(prefix)) {
        reasons.push(`Denied path touched: ${file}`);
      }
    }
  }

  return {
    allow: reasons.length === 0,
    reasons,
    changedFiles,
  };
}
