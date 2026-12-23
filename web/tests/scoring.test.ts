import { describe, expect, it } from "vitest";
import { averageScore, rubricToScore } from "@/lib/scoring";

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
