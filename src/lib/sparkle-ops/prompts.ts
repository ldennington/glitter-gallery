import type {
  AlertPayload,
  FixArtifact,
  ReproduceArtifact,
  StageName,
  TriageArtifact,
} from "./types";

const ARTIFACT_FOOTER = `
Return your final answer as a single JSON object inside a \`\`\`json code fence.
Do not include commentary after the JSON block.
`;

export function jsonResultPrompt(stage: StageName): string {
  return `The previous turn did not put the ${stage} artifact in your final message.

Reply now with ONLY a \`\`\`json code fence containing the required ${stage} JSON object.
No plan, no summary, no extra commentary.`;
}

export function triagePrompt(alert: AlertPayload): string {
  return `You are Sparkle Ops triage (read-only).

Incident alert:
${JSON.stringify(alert, null, 2)}

Investigate checkout/revenue path failures in this Next.js glitter e-commerce repo.
Focus on pricing, orders API, and checkout UI.

Do NOT edit any files. Read-only investigation only.

Required JSON artifact shape:
{
  "diagnosis": "string",
  "suspectedFiles": ["path/to/file.ts"],
  "blastRadius": "low|medium|high",
  "severity": "string"
}
${ARTIFACT_FOOTER}`;
}

export function reproducePrompt(
  alert: AlertPayload,
  triage: TriageArtifact
): string {
  return `You are Sparkle Ops reproduce.

Alert:
${JSON.stringify(alert, null, 2)}

Triage:
${JSON.stringify(triage, null, 2)}

Write a failing Jest regression test that captures the checkout/pricing bug.
The test must fail against current main behavior (PEAK20 double-discount bug).
Place the test under src/lib/__tests__/ or src/app/api/**/__tests__/.
Do not fix production code yet.

Required JSON artifact shape:
{
  "testPath": "src/lib/__tests__/pricing.peak.test.ts",
  "failingAssertion": "what the test expects"
}
${ARTIFACT_FOOTER}`;
}

export function fixPrompt(
  alert: AlertPayload,
  triage: TriageArtifact,
  reproduce: ReproduceArtifact,
  branchName: string,
  verifyLogs?: string
): string {
  const retryNote = verifyLogs
    ? `\nPrevious verify failed:\n${verifyLogs}\n`
    : "";

  return `You are Sparkle Ops fix.

Alert:
${JSON.stringify(alert, null, 2)}

Triage:
${JSON.stringify(triage, null, 2)}

Reproduce:
${JSON.stringify(reproduce, null, 2)}

Branch: ${branchName}
Commit your fix on the currently checked-out branch. Do not create a different branch.
If ${reproduce.testPath} is missing on this branch, recreate that failing regression test first, then fix production code.
Fix the PEAK20 pricing bug so checkout succeeds and the regression test passes.
Do NOT delete or weaken the regression test.

${retryNote}

Required JSON artifact shape:
{
  "branch": "${branchName}",
  "summary": "what you changed",
  "filesChanged": ["src/lib/pricing.ts"]
}
${ARTIFACT_FOOTER}`;
}

export function policyPrompt(
  changedFiles: string[],
  heuristicReasons: string[]
): string {
  return `You are Sparkle Ops blast-radius policy reviewer (read-only).

Changed files:
${changedFiles.join("\n")}

Heuristic review notes:
${heuristicReasons.length ? heuristicReasons.join("\n") : "none"}

Review whether this diff is safe to auto-merge via PR for a checkout/pricing fix.
Deny if auth, schema, infra, or unrelated areas were touched.

Required JSON artifact shape:
{
  "verdict": {
    "allowAutoPR": true,
    "reasons": ["short reason"]
  }
}
${ARTIFACT_FOOTER}`;
}

export function prPrompt(
  branchName: string,
  fix: FixArtifact,
  verifyPassed: boolean,
  title: string
): string {
  return `You are Sparkle Ops PR stage.

Branch: ${branchName}
Fix summary: ${fix.summary}
Verify passed: ${verifyPassed}

Open a pull request for this branch.
Use this exact short title (do not expand it with the fix summary):
${title}

Put the incident context, regression test, and fix summary in the PR body.
Do not request reviewers. The worker will auto-merge this PR after it is opened.

Required JSON artifact shape:
{
  "prUrl": "https://github.com/org/repo/pull/123",
  "title": "${title}"
}
${ARTIFACT_FOOTER}`;
}
