import { describe, expect, it } from "vitest";
import { averageScore, computeMatch, normalizeSkill, rubricToScore } from "@/lib/scoring";

describe("normalizeSkill", () => {
  it("handles case, dots and aliases", () => {
    expect(normalizeSkill("React.js")).toBe("react");
    expect(normalizeSkill(" Node.JS ")).toBe("node");
    expect(normalizeSkill("PostgreSQL")).toBe("postgres");
    expect(normalizeSkill("C++")).toBe("c++");
  });
});

describe("computeMatch", () => {
  it("weights required 80% and nice-to-have 20%", () => {
    const r = computeMatch({
      cvSkills: ["React", "SQL"],
      matchedSkills: [],
      requiredSkills: ["React", "SQL", "Docker", "Git"],
      niceToHaveSkills: ["AWS"],
    });
    // required 2/4 = 0.5 -> 0.4, nice 0/1 -> 0
    expect(r.score).toBe(40);
    expect(r.missing).toEqual(["Docker", "Git"]);
    expect(r.niceMissing).toEqual(["AWS"]);
  });

  it("uses only required skills when there are no nice-to-have skills", () => {
    const r = computeMatch({ cvSkills: ["reactjs"], matchedSkills: [], requiredSkills: ["React", "TS"], niceToHaveSkills: [] });
    expect(r.score).toBe(50);
  });

  it("counts AI-matched skills and ignores duplicates", () => {
    const r = computeMatch({ cvSkills: [], matchedSkills: ["Python"], requiredSkills: ["Python", "python"], niceToHaveSkills: [] });
    expect(r.score).toBe(100);
  });

  it("returns 0 when the job lists no skills", () => {
    expect(computeMatch({ cvSkills: ["x"], matchedSkills: [], requiredSkills: [], niceToHaveSkills: [] }).score).toBe(0);
  });
});

describe("rubric", () => {
  it("converts 5 x 1-5 scores to 0-100", () => {
    expect(rubricToScore({ a: 5, b: 5, c: 5, d: 5, e: 5 })).toBe(100);
    expect(rubricToScore({ a: 3, b: 4, c: 3, d: 2, e: 4 })).toBe(64);
    expect(rubricToScore({})).toBe(0);
  });

  it("averages only answered questions", () => {
    expect(averageScore([80, null, 60])).toBe(70);
    expect(averageScore([null])).toBeNull();
  });
});
