import type {
  FixArtifact,
  PolicyArtifact,
  PrArtifact,
  ReproduceArtifact,
  StageName,
  TriageArtifact,
  VerifyArtifact,
} from "./types";

function extractJsonBlock(text: string): string {
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1);
  }

  throw new Error("No JSON artifact found in agent output.");
}

export function parseArtifact<T>(
  stage: StageName,
  resultText: string
): T {
  const raw = extractJsonBlock(resultText);
  const parsed = JSON.parse(raw) as T;
  validateArtifact(stage, parsed);
  return parsed;
}

function validateArtifact(stage: StageName, artifact: unknown): void {
  if (!artifact || typeof artifact !== "object") {
    throw new Error(`Invalid ${stage} artifact: not an object.`);
  }

  switch (stage) {
    case "triage": {
      const a = artifact as TriageArtifact;
      if (!a.diagnosis || !Array.isArray(a.suspectedFiles)) {
        throw new Error("Invalid triage artifact.");
      }
      break;
    }
    case "reproduce": {
      const a = artifact as ReproduceArtifact;
      if (!a.testPath || !a.failingAssertion) {
        throw new Error("Invalid reproduce artifact.");
      }
      break;
    }
    case "fix": {
      const a = artifact as FixArtifact;
      if (!a.branch || !a.summary) {
        throw new Error("Invalid fix artifact.");
      }
      break;
    }
    case "verify": {
      const a = artifact as VerifyArtifact;
      if (!a.verify || typeof a.verify.test !== "boolean") {
        throw new Error("Invalid verify artifact.");
      }
      break;
    }
    case "policy": {
      const a = artifact as PolicyArtifact;
      if (!a.verdict || typeof a.verdict.allowAutoPR !== "boolean") {
        throw new Error("Invalid policy artifact.");
      }
      break;
    }
    case "pr": {
      const a = artifact as PrArtifact;
      if (!a.prUrl || !a.title) {
        throw new Error("Invalid pr artifact.");
      }
      break;
    }
    default:
      break;
  }
}
