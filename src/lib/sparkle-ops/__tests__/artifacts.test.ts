import { parseGithubRepoSlug } from "../config";
import { parseArtifact } from "../artifacts";
import { sortStagesByPipeline, STAGE_ORDER } from "../types";

describe("parseArtifact", () => {
  it("reads a fenced json block", () => {
    const text = `Notes\n\`\`\`json\n{"diagnosis":"peak promo","suspectedFiles":["src/lib/pricing.ts"]}\n\`\`\``;
    expect(parseArtifact("triage", text)).toEqual({
      diagnosis: "peak promo",
      suspectedFiles: ["src/lib/pricing.ts"],
    });
  });

  it("reads a fence without a json tag", () => {
    const text = `\`\`\`\n{"testPath":"src/lib/__tests__/pricing.peak.test.ts","failingAssertion":"no double discount"}\n\`\`\``;
    expect(parseArtifact("reproduce", text)).toEqual({
      testPath: "src/lib/__tests__/pricing.peak.test.ts",
      failingAssertion: "no double discount",
    });
  });

  it("throws when no json is present", () => {
    expect(() => parseArtifact("triage", "Created a plan for the incident.")).toThrow(
      "No JSON artifact found in agent output."
    );
  });
});

describe("parseGithubRepoSlug", () => {
  it("parses https github urls", () => {
    expect(
      parseGithubRepoSlug("https://github.com/ldennington/glitter-gallery.git")
    ).toBe("ldennington/glitter-gallery");
  });
});

describe("sortStagesByPipeline", () => {
  it("puts triage first even when it was created last", () => {
    const reversed = [...STAGE_ORDER].reverse().map((stage) => ({ stage }));
    expect(sortStagesByPipeline(reversed).map((row) => row.stage)).toEqual([
      ...STAGE_ORDER,
    ]);
  });
});
