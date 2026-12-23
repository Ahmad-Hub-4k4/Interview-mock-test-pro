// Tests the interview actions with a fake database and a fake AI. CV upload and match are in cv-review.test.ts.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { startInterview, submitAnswer } from "@/app/(app)/interview/actions";
import { generateJson } from "@/lib/ai/client";
import { requireUser } from "@/lib/auth";
import { fakeSupabase } from "./fake-supabase";
import { mockEvaluation, mockQuestions } from "./mock-ai";

vi.mock("@/lib/auth");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("@/lib/ai/client", () => ({ generateJson: vi.fn(), isAiConfigured: () => Boolean(process.env.GEMINI_API_KEY) }));

const Q_ID = "40000000-0000-4000-8000-000000000001";
const ANSWER = "I built a small project and tested it with my team.";

let db: ReturnType<typeof fakeSupabase>;

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}
const start = () => startInterview(null, form({ role: "Web Developer", difficulty: "Beginner", interview_type: "Technical" }));
const answer = () => submitAnswer(null, form({ question_id: Q_ID, answer: ANSWER }));
const usage = () => (db.tables.ai_usage ?? []).map((row) => row.kind);

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key-not-real");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(generateJson).mockReset();
  db = fakeSupabase({
    profiles: [{ id: "user-a", plan: "free", feedback_language: "en" }],
    interview_sessions: [{ id: "s1", status: "in_progress" }],
    interview_questions: [{ id: Q_ID, session_id: "s1", question: "Q?", answer: null, score: null }],
  });
  vi.mocked(requireUser).mockResolvedValue({ supabase: db.client, user: { id: "user-a" } } as never);
});

describe("starting an interview", () => {
  it("saves the interview with 5 questions", async () => {
    vi.mocked(generateJson).mockResolvedValue(mockQuestions("Web Developer", 5, []));
    await expect(start()).rejects.toThrow(/REDIRECT \/interview\//);
    expect(db.tables.interview_questions).toHaveLength(6); // 1 from the setup + 5 new
    expect(usage()).toEqual(["start_attempt", "interview_start"]);
  });

  it("asks about the missing skills of a match, from the old and the new scoring method", async () => {
    const MATCH_ID = "20000000-0000-4000-8000-000000000001";
    db.tables.match_results = [{ id: MATCH_ID, result: { missing_skills: ["Docker"], nice_missing: ["AWS"] } }];
    vi.mocked(generateJson).mockResolvedValue(mockQuestions("Web Developer", 5, ["Docker"]));
    const values = { role: "Web Developer", difficulty: "Beginner", interview_type: "Technical", match_id: MATCH_ID };
    await expect(startInterview(null, form(values))).rejects.toThrow(/REDIRECT/);
    expect(vi.mocked(generateJson).mock.calls[0][0].prompt).toMatch(/Docker[^]*AWS/);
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
