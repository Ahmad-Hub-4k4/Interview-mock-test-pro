// Tests upload, review and match with a fake database and a fake AI.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeMatch } from "@/app/(app)/match/actions";
import { readSavedCv, saveReview, uploadCv } from "@/app/(app)/match/cv/actions";
import { generateJson } from "@/lib/ai/client";
import { AiError } from "@/lib/ai/errors";
import { requireUser } from "@/lib/auth";
import type { MatchResult } from "@/lib/schemas";
import { asFile, CV_TEXT, makePdf } from "./cv-files";
import { fakeSupabase } from "./fake-supabase";
import { mockCompare, mockDetails, mockRequirement as req } from "./mock-ai";

vi.mock("@/lib/auth");
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("@/lib/ai/client", () => ({ generateJson: vi.fn(), isAiConfigured: () => Boolean(process.env.GEMINI_API_KEY) }));

const CV_ID = "10000000-0000-4000-8000-000000000001";
const JOB = "We need a junior developer who knows React, SQL and Docker. ".repeat(3);

let db: ReturnType<typeof fakeSupabase>;
const usage = () => (db.tables.ai_usage ?? []).map((row) => row.kind);
const ai = vi.mocked(generateJson);

function form(values: Record<string, string | File>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}
const upload = (file: File) => uploadCv(null, form({ cv_file: file }));
const review = (details: unknown, id = CV_ID) => saveReview(id, null, form({ details: JSON.stringify(details) }));
const match = () => analyzeMatch(null, form({ cv_id: CV_ID, job_title: "Dev", job_description: JOB }));

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key-not-real");
  vi.spyOn(console, "error").mockImplementation(() => {});
  ai.mockReset();
  db = fakeSupabase({ profiles: [{ id: "user-a", plan: "free" }], cv_documents: [] });
  vi.mocked(requireUser).mockResolvedValue({ supabase: db.client, user: { id: "user-a" } } as never);
});

const savedCv = (changes = {}) =>
  db.tables.cv_documents.push({
    id: CV_ID, extracted_text: CV_TEXT, parsed: mockDetails(), reviewed_at: "2026-12-23T00:00:00Z", text_source: "text", ...changes,
  });

describe("upload", () => {
  const nothingSaved = () => expect([db.tables.cv_documents.length, db.files.size]).toEqual([0, 0]);

  it("saves the text and details once, not yet reviewed, and opens the review page", async () => {
    ai.mockResolvedValue(mockDetails());
    await expect(upload(asFile(makePdf(CV_TEXT)))).rejects.toThrow(/REDIRECT \/match\/cv\//);
    expect(db.files.size).toBe(1);
    expect(db.tables.cv_documents).toHaveLength(1);
    expect(db.tables.cv_documents[0]).toMatchObject({ text_source: "text", parsed: mockDetails() });
    expect(db.tables.cv_documents[0].reviewed_at).toBeUndefined();
    expect(usage()).toEqual(["start_attempt"]); // no monthly match is used
  });

  it("reads a scan with AI and marks it as a scan", async () => {
    ai.mockResolvedValueOnce({ text: CV_TEXT }).mockResolvedValueOnce(mockDetails());
    await expect(upload(asFile(makePdf("", { image: true })))).rejects.toThrow(/REDIRECT/);
    expect(ai.mock.calls[0][0].file?.mimeType).toBe("application/pdf");
    expect(db.tables.cv_documents[0].text_source).toBe("scan");
  });

  it("a scan without readable text is an error, not an empty CV", async () => {
    ai.mockResolvedValue({ text: "" });
    expect((await upload(asFile(makePdf("", { image: true }))))?.error).toMatch(/could not find enough text/);
    nothingSaved();
  });

  it("a bad file costs no AI request", async () => {
    expect((await upload(asFile("<html></html>")))?.error).toMatch(/not a real PDF/);
    expect(ai).not.toHaveBeenCalled();
    expect(usage()).toEqual([]);
    nothingSaved();
  });

  it("saves nothing when the AI fails or finds nothing", async () => {
    ai.mockRejectedValueOnce(new AiError("unavailable"));
    expect((await upload(asFile(makePdf(CV_TEXT))))?.error).toMatch(/could not be reached/);
    ai.mockResolvedValueOnce(mockDetails({ skills: [], education: [], experience: [], projects: [] }));
    expect((await upload(asFile(makePdf(CV_TEXT))))?.error).toMatch(/found no education/);
    nothingSaved();
  });

  it.each(["upload", "insert cv_documents"])("leaves nothing behind when '%s' fails", async (step) => {
    ai.mockResolvedValue(mockDetails());
    db.failing.add(step);
    expect((await upload(asFile(makePdf(CV_TEXT))))?.error).toMatch(/Could not save/);
    nothingSaved();
  });
});

describe("review", () => {
  beforeEach(() => void savedCv({ reviewed_at: null }));

  it("saves the user's corrections and remembers removed skills", async () => {
    const edited = mockDetails({ skills: ["ReactJS", "SQL", "Figma"] });
    edited.experience[0].end = "present";
    await expect(review(edited)).rejects.toThrow(`REDIRECT /match?cv=${CV_ID}`);
    const [cv] = db.tables.cv_documents;
    expect(cv.reviewed_at).toBeTruthy();
    // React is only renamed, so it is not a removed skill.
    expect(cv.parsed).toEqual({ ...edited, removed_skills: ["TypeScript", "Git"] });
  });

  it("a skill that is added back is no longer removed", async () => {
    await review(mockDetails({ skills: ["React"] })).catch(() => {});
    await review(mockDetails()).catch(() => {});
    expect(db.tables.cv_documents[0].parsed).toEqual(mockDetails());
  });

  it("refuses unusable input and wrong dates", async () => {
    expect((await saveReview(CV_ID, null, form({ details: "{" })))?.error).toMatch(/could not be read/);
    expect((await review({ skills: "x" }))?.error).toBeTruthy();
    const dates = mockDetails();
    dates.experience[0].end = "2020-01";
    expect((await review(dates))?.error).toMatch(/ends before it starts/);
    expect(db.tables.cv_documents[0].reviewed_at).toBeNull();
  });

  it("does not claim success for a CV that is not the user's, or when saving fails", async () => {
    expect((await review(mockDetails(), "10000000-0000-4000-8000-000000000009"))?.error).toMatch(/not found/);
    db.failing.add("update cv_documents");
    expect((await review(mockDetails()))?.error).toMatch(/Could not save/);
  });

  it("reads the details of a CV from before the review step", async () => {
    db.tables.cv_documents[0].parsed = null;
    ai.mockResolvedValue(mockDetails());
    await expect(readSavedCv(CV_ID)).rejects.toThrow(`REDIRECT /match/cv/${CV_ID}`);
    expect(db.tables.cv_documents[0]).toMatchObject({ parsed: mockDetails(), reviewed_at: null });
  });
});

describe("match", () => {
  const good = mockCompare([req("React"), req("SQL"), req("Docker", { status: "not_found", quote: "" })]);

  it("needs a reviewed CV", async () => {
    savedCv({ reviewed_at: null });
    expect((await match())?.error).toMatch(/Check your CV details first/);
    expect(ai).not.toHaveBeenCalled();
  });

  it("saves the checked result, counts once and opens it", async () => {
    savedCv();
    ai.mockResolvedValue(good);
    await expect(match()).rejects.toThrow(/REDIRECT \/match\//);
    const [row] = db.tables.match_results;
    const result = row.result as MatchResult;
    expect(row).toMatchObject({ cv_id: CV_ID, score: result.details!.score });
    expect(result).toMatchObject({ matched_skills: ["React", "SQL"], missing_skills: ["Docker"], details: { from_scan: false } });
    expect(usage()).toEqual(["start_attempt", "cv_match"]);
  });

  it("without a key: honest error, nothing saved, typed text kept", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    savedCv();
    const state = await match();
    expect(state?.error).toMatch(/not set up/);
    expect(state?.values).toMatchObject({ job_description: JOB, cv_id: CV_ID });
    expect(usage()).toEqual([]);
  });

  it("a failed AI call, or a job without clear skills, does not use the monthly limit", async () => {
    savedCv();
    ai.mockRejectedValueOnce(new AiError("rate_limited"));
    expect((await match())?.error).toMatch(/too many requests/);
    ai.mockResolvedValueOnce(mockCompare([]));
    expect((await match())?.error).toMatch(/Not enough information/);
    expect(db.tables.match_results ?? []).toHaveLength(0);
    expect(usage()).toEqual(["start_attempt", "start_attempt"]);
  });

  it("stops when the limits cannot be read, and reports a failed save", async () => {
    savedCv();
    db.failing.add("select ai_usage");
    expect((await match())?.error).toMatch(/database/);
    expect(ai).not.toHaveBeenCalled();
    db.failing.clear();
    db.failing.add("insert match_results");
    ai.mockResolvedValue(good);
    expect((await match())?.error).toMatch(/Could not save/);
    expect(usage()).not.toContain("cv_match");
  });
});
