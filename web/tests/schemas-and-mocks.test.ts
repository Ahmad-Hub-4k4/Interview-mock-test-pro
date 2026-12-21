import { describe, expect, it } from "vitest";
import { mockEvaluation, mockMatch, mockQuestions } from "@/lib/mock-ai";
import { ApplicationSchema, EvaluationSchema, MatchAiSchema, QuestionSetSchema } from "@/lib/schemas";
import { suggestNextActions } from "@/lib/suggestions";

describe("mock AI output matches the real schemas", () => {
  it("match", () => {
    const m = MatchAiSchema.parse(mockMatch("I know React and SQL", "Need React, Docker and SQL"));
    expect(m.missing_skills).toEqual(["Docker"]);
  });
  it("questions", () => {
    expect(QuestionSetSchema.parse(mockQuestions("Web Developer", 5, ["Docker"])).questions).toHaveLength(5);
  });
  it("evaluation", () => {
    expect(() => EvaluationSchema.parse(mockEvaluation("short answer"))).not.toThrow();
  });
});

describe("ApplicationSchema", () => {
  const base = { company: "Systems Ltd", role: "Intern", job_link: "", status: "applied", deadline: "", notes: "", match_id: null };
  it("turns empty optional fields into null", () => {
    const a = ApplicationSchema.parse(base);
    expect(a.job_link).toBeNull();
    expect(a.deadline).toBeNull();
  });
  it("rejects non-http links and bad status", () => {
    expect(ApplicationSchema.safeParse({ ...base, job_link: "javascript:alert(1)" }).success).toBe(false);
    expect(ApplicationSchema.safeParse({ ...base, status: "hired" }).success).toBe(false);
  });
});

describe("suggestNextActions", () => {
  it("asks a new user to start with a CV match", () => {
    const s = suggestNextActions({ matchCount: 0, lastMatch: null, interviewCount: 0, lastInterviewScore: null, applicationCount: 0, deadlinesThisWeek: 0 });
    expect(s[0].href).toBe("/match");
  });
  it("links missing skills to an interview and caps at 3", () => {
    const s = suggestNextActions({
      matchCount: 2, lastMatch: { id: "m1", score: 40, missing: ["SQL"] }, interviewCount: 1,
      lastInterviewScore: 40, applicationCount: 0, deadlinesThisWeek: 2,
    });
    expect(s).toHaveLength(3);
    expect(s[0].href).toBe("/interview?matchId=m1");
  });
});
