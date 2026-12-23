import { describe, expect, it } from "vitest";
import { mockCompare, mockDetails, mockEvaluation, mockQuestions, mockRequirement } from "./mock-ai";
import { ApplicationSchema, CompareAiSchema, CvDetailsSchema, EvaluationSchema, QuestionSetSchema } from "@/lib/schemas";
import { suggestNextActions } from "@/lib/suggestions";

describe("mock AI output matches the real schemas", () => {
  it("CV details", () => {
    expect(CvDetailsSchema.parse(mockDetails())).toEqual(mockDetails());
  });
  it("comparison with a job", () => {
    const compare = mockCompare([mockRequirement("React")]);
    expect(CompareAiSchema.parse(compare)).toEqual(compare);
  });
  it("questions", () => {
    expect(QuestionSetSchema.parse(mockQuestions("Web Developer", 5, ["Docker"])).questions).toHaveLength(5);
  });
  it("evaluation", () => {
    expect(() => EvaluationSchema.parse(mockEvaluation("short answer"))).not.toThrow();
  });
});

describe("CV dates", () => {
  const read = (start: string, end: string) => {
    const [job] = mockDetails().experience;
    const [entry] = CvDetailsSchema.parse(mockDetails({ experience: [{ ...job, start, end }] })).experience;
    return [entry.start, entry.end];
  };
  it("keeps clear months and empties the rest, so nothing is guessed", () => {
    expect(read("2024-06", "Present")).toEqual(["2024-06", "present"]);
    expect(read("2024", "June 2024")).toEqual(["", ""]);
    expect(read("2024-13", "")).toEqual(["", ""]);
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
