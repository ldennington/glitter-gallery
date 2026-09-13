import type {
  FixArtifact,
  PolicyArtifact,
  PrArtifact,
  ReproduceArtifact,
  StageName,
  TriageArtifact,
  VerifyArtifact,
} from "./types";

export function* jsonCandidates(text: string): Generator<string> {
  const trimmed = text.trim();
  if (!trimmed) {
    return;
  }

  for (const match of trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) {
    const body = match[1]?.trim();
    if (body) {
      yield body;
    }
  }

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    yield trimmed;
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    yield trimmed.slice(firstBrace, lastBrace + 1);
  }
}

export function parseArtifact<T>(stage: StageName, resultText: string): T {
  let lastError: Error | undefined;

  for (const raw of jsonCandidates(resultText)) {
    try {
      const parsed = JSON.parse(raw) as T;
      validateArtifact(stage, parsed);
      return parsed;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
  }

  throw lastError ?? new Error("No JSON artifact found in agent output.");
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
