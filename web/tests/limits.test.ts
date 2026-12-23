import { describe, expect, it } from "vitest";
import { QUESTIONS_PER_INTERVIEW } from "@/lib/constants";
import { burstLimitError, monthlyLimitError } from "@/lib/limits";

describe("monthlyLimitError", () => {
  it("allows a free user under the limit", () => {
    expect(monthlyLimitError("free", "cv_match", 2)).toBeNull();
  });
  it("blocks a free user at the limit", () => {
    expect(monthlyLimitError("free", "cv_match", 3)).toMatch(/all 3 CV matches/);
    expect(monthlyLimitError("free", "interview_start", 2)).toMatch(/mock interviews/);
  });
  it("gives pro users higher limits", () => {
    expect(monthlyLimitError("pro", "cv_match", 3)).toBeNull();
  });
});

describe("burstLimitError", () => {
  it("allows two full interviews in a row", () => {
    expect(burstLimitError("start_attempt", 1)).toBeNull();
    expect(burstLimitError("answer_attempt", 2 * QUESTIONS_PER_INTERVIEW - 1)).toBeNull();
  });
  it("blocks rapid repeats", () => {
    expect(burstLimitError("start_attempt", 10)).toMatch(/Too many/);
    expect(burstLimitError("answer_attempt", 20)).toMatch(/Too many/);
  });
});
