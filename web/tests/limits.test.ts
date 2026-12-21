import { describe, expect, it } from "vitest";
import { limitError } from "@/lib/limits";

describe("limitError", () => {
  it("allows a free user under the monthly limit", () => {
    expect(limitError("free", "cv_match", 2, 0)).toBeNull();
  });
  it("blocks a free user at the monthly limit", () => {
    expect(limitError("free", "cv_match", 3, 0)).toMatch(/all 3 CV matches/);
    expect(limitError("free", "interview_start", 2, 0)).toMatch(/mock interviews/);
  });
  it("gives pro users higher limits", () => {
    expect(limitError("pro", "cv_match", 3, 0)).toBeNull();
  });
  it("applies the burst limit to every kind", () => {
    expect(limitError("pro", "interview_eval", 0, 10)).toMatch(/Too many/);
  });
  it("does not limit answer evaluations monthly", () => {
    expect(limitError("free", "interview_eval", 999, 0)).toBeNull();
  });
});
