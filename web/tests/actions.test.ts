// Tests the match and interview actions with a fake database and a fake AI.
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { startInterview, submitAnswer } from "@/app/(app)/interview/actions";
import { analyzeMatch } from "@/app/(app)/match/actions";
import { generateJson } from "@/lib/ai/client";
import { AiError } from "@/lib/ai/errors";
import { requireUser } from "@/lib/auth";
import { fakeSupabase } from "./fake-supabase";
import { mockEvaluation, mockMatch, mockQuestions } from "./mock-ai";

vi.mock("@/lib/auth");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("@/lib/ai/client", () => ({ generateJson: vi.fn(), isAiConfigured: () => Boolean(process.env.GEMINI_API_KEY) }));

const CV_ID = "10000000-0000-4000-8000-000000000001";
const Q_ID = "40000000-0000-4000-8000-000000000001";
const JOB = "We need a junior developer who knows React, SQL and Docker. ".repeat(3);
const ANSWER = "I built a small project and tested it with my team.";

let db: ReturnType<typeof fakeSupabase>;

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}
const match = () => analyzeMatch(null, form({ saved_cv_id: CV_ID, job_title: "Dev", job_description: JOB }));
const matchWithFile = () => {
  const data = form({ job_title: "Dev", job_description: JOB });
  data.set("cv_file", new File([readFileSync("tests/fixtures/sample-cv.pdf")], "cv.pdf", { type: "application/pdf" }));
  return analyzeMatch(null, data);
};
const start = () => startInterview(null, form({ role: "Web Developer", difficulty: "Beginner", interview_type: "Technical" }));
const answer = () => submitAnswer(null, form({ question_id: Q_ID, answer: ANSWER }));
const usage = () => (db.tables.ai_usage ?? []).map((row) => row.kind);

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key-not-real");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(generateJson).mockReset();
  db = fakeSupabase({
    profiles: [{ id: "user-a", plan: "free", feedback_language: "en" }],
    cv_documents: [{ id: CV_ID, extracted_text: "I know React and SQL" }],
    interview_sessions: [{ id: "s1", status: "in_progress" }],
    interview_questions: [{ id: Q_ID, session_id: "s1", question: "Q?", answer: null, score: null }],
  });
  vi.mocked(requireUser).mockResolvedValue({ supabase: db.client, user: { id: "user-a" } } as never);
});

describe("CV match", () => {
  it("without a key: honest error, nothing saved, typed text kept", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const state = await match();
    expect(state?.error).toMatch(/not set up/);
    expect(state?.values?.job_description).toBe(JOB);
    expect(db.tables.match_results ?? []).toHaveLength(0);
    expect(usage()).toEqual([]);
    expect(generateJson).not.toHaveBeenCalled();
  });

  it("a failed AI call does not use up the monthly limit", async () => {
    vi.mocked(generateJson).mockRejectedValue(new AiError("rate_limited"));
    expect((await match())?.error).toMatch(/too many requests/);
    expect(usage()).toEqual(["start_attempt"]);
  });

  it("a success is saved, counted once and opened", async () => {
    vi.mocked(generateJson).mockResolvedValue(mockMatch("React SQL", JOB));
    await expect(match()).rejects.toThrow(/REDIRECT \/match\//);
    expect(db.tables.match_results).toHaveLength(1);
    expect(usage()).toEqual(["start_attempt", "cv_match"]);
  });

  it("stops when the limits cannot be read", async () => {
    db.failing.add("select ai_usage");
    expect((await match())?.error).toMatch(/database/);
    expect(generateJson).not.toHaveBeenCalled();
  });
});

describe("CV match with a new file", () => {
  const cvCount = () => db.tables.cv_documents.length - 1; // 1 is from the setup

  it("saves the CV once when it works", async () => {
    vi.mocked(generateJson).mockResolvedValue(mockMatch("React SQL", JOB));
    await expect(matchWithFile()).rejects.toThrow(/REDIRECT/);
    expect([cvCount(), db.files.size]).toEqual([1, 1]);
    expect(db.tables.match_results[0].cv_id).toBe(db.tables.cv_documents[1].id);
  });

  it("saves no CV when the AI fails, also after a retry", async () => {
    vi.mocked(generateJson).mockRejectedValue(new AiError("unavailable"));
    await matchWithFile();
    expect((await matchWithFile())?.error).toMatch(/Choose your CV file again/);
    expect([cvCount(), db.files.size]).toEqual([0, 0]);
  });

  it.each(["upload", "insert cv_documents", "insert match_results"])("leaves no CV behind when '%s' fails", async (step) => {
    vi.mocked(generateJson).mockResolvedValue(mockMatch("React SQL", JOB));
    db.failing.add(step);
    expect((await matchWithFile())?.error).toMatch(/Could not save/);
    expect([cvCount(), db.files.size]).toEqual([0, 0]);
    expect(usage()).toEqual(["start_attempt"]);
  });
});

describe("starting an interview", () => {
  it("saves the interview with 5 questions", async () => {
    vi.mocked(generateJson).mockResolvedValue(mockQuestions("Web Developer", 5, []));
    await expect(start()).rejects.toThrow(/REDIRECT \/interview\//);
    expect(db.tables.interview_questions).toHaveLength(6); // 1 from the setup + 5 new
    expect(usage()).toEqual(["start_attempt", "interview_start"]);
  });

  it("leaves no empty interview when the questions cannot be saved", async () => {
    vi.mocked(generateJson).mockResolvedValue(mockQuestions("Web Developer", 5, []));
    db.failing.add("insert interview_questions");
    expect((await start())?.error).toMatch(/Could not save the questions/);
    expect(db.tables.interview_sessions).toHaveLength(1); // only the one from the setup
    expect(usage()).toEqual(["start_attempt"]);
  });
});

describe("answering", () => {
  it("saves the evaluation and finishes the interview", async () => {
    vi.mocked(generateJson).mockResolvedValue(mockEvaluation(ANSWER));
    expect(await answer()).toEqual({ success: "Answer evaluated." });
    expect(db.tables.interview_questions[0].answer).toBe(ANSWER);
    expect(db.tables.interview_sessions[0].status).toBe("completed");
  });

  it("does not claim success when saving fails, and keeps the typed answer", async () => {
    vi.mocked(generateJson).mockResolvedValue(mockEvaluation(ANSWER));
    db.failing.add("update interview_questions");
    const state = await answer();
    expect(state?.error).toMatch(/could not be saved/);
    expect(state?.success).toBeUndefined();
    expect(state?.values?.answer).toBe(ANSWER);
  });

  it("two clicks at once save one evaluation", async () => {
    vi.mocked(generateJson).mockResolvedValue(mockEvaluation(ANSWER));
    const states = await Promise.all([answer(), answer()]);
    expect(states.filter((s) => s?.success)).toHaveLength(1);
    expect(states.filter((s) => s?.error?.includes("already answered"))).toHaveLength(1);
  });
});
