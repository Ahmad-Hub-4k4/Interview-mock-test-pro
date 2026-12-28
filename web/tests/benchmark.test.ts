// Checks the benchmark itself, without AI: are the labels possible, and does the app reach them with perfect evidence?
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkRequirement, findQuote, namesSkill, scoreMatch } from "@/lib/match-score";
import { HELDOUT_CASES } from "./benchmark/cases-heldout";
import { TUNE_CASES } from "./benchmark/cases-tune";
import { measure, ratingAgreement, type Run } from "./benchmark/metrics";
import { RATINGS } from "./benchmark/ratings";
import { expectedValues, scoreFrom, TODAY, type Case } from "./benchmark/types";
import { mockCompare, mockDetails, mockRequirement } from "./mock-ai";

const ALL = [...TUNE_CASES, ...HELDOUT_CASES].sort((a, b) => a.id - b.id);
const section = (cv: string, name: string) => cv.split(new RegExp(`^${name}$`, "m"))[1]?.split(/\n(?:Education|Skills|Experience|Summary)\n/)[0].trim() ?? "";
const details = (c: Case) =>
  mockDetails({ skills: section(c.cv, "Skills").split(/,\s*/), education: [], experience: [], projects: [{ title: "Projects", text: section(c.cv, "Projects") }] });
const perfect = (c: Case) =>
  c.requirements.map((r) =>
    mockRequirement(r.name, { kind: r.kind, status: r.status, quote: r.status === "not_found" ? "" : (r.quote ?? findQuote(c.cv, r.name)?.text ?? findQuote(c.cv, r.name.replace(/s$/, ""))?.text ?? ""), project_quote: r.project ?? "" }),
  );

it("has 12 tuning and 8 held-out cases, 20 different ones", () => {
  expect([TUNE_CASES.length, HELDOUT_CASES.length]).toEqual([12, 8]);
  expect(ALL.map((c) => c.id)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  expect(ALL.filter((c) => c.scan).every((c) => existsSync(`tests/fixtures/${c.scan}`))).toBe(true);
});

describe.each(ALL)("case $id: $title", (c) => {
  it("every label is really in the job and the CV", () => {
    for (const r of c.requirements) {
      expect(namesSkill(c.job, r.name), `${r.name} in the job`).toBe(true);
      const shown = namesSkill(c.cv, r.name) || (r.quote && r.why && findQuote(c.cv, r.quote));
      expect(Boolean(shown) || r.status !== "met", `${r.name} in the CV`).toBe(true);
      if (r.status === "partly") expect(r.quote && r.why, r.name).toBeTruthy();
    }
  });

  it("with perfect evidence, the code gives the expected statuses", () => {
    perfect(c).forEach((r, i) => {
      const label = c.requirements[i];
      const result = checkRequirement(r, c.cv, details(c));
      expect([r.name, result.status]).toEqual([label.name, label.status]);
      expect([r.name, result.project?.quote ?? null]).toEqual([label.name, label.project ?? null]);
    });
  });
});

it("a perfect AI gets perfect numbers, and a false match is found", () => {
  const cases = ALL.filter((c) => !c.experience && !c.education);
  const run = (c: Case, requirements = perfect(c)): Run => {
    const ai = mockCompare(requirements);
    return { id: c.id, run: 1, models: [], seconds: 0, ai, score: scoreMatch(ai, c.cv, c.job, details(c), TODAY) };
  };
  expect(measure(cases, cases.map((c) => run(c)))).toMatchObject({ precision: 1, recall: 1, averageError: 0, falseMatches: [], extra: [], failed: [] });

  const [c] = cases;
  const wrong = perfect(c).map((r) => (r.name === "Docker" ? { ...r, status: "met" as const, quote: "MySQL" } : r));
  const result = measure([c], [run(c, wrong)]);
  expect(result.falseMatches.map((f) => f.name)).toEqual(["Docker"]);
  expect(result.precision).toBe(0.75);
});

it("every case has a rating, and wrong order against the ratings is found", () => {
  expect(Object.keys(RATINGS).map(Number)).toEqual(ALL.map((c) => c.id));
  const ratings = { 1: "strong", 2: "medium", 3: "weak" };
  const scores = [{ id: 1, got: 80 }, { id: 2, got: 30 }, { id: 3, got: 40 }];
  expect(ratingAgreement(scores, ratings)).toEqual({ pairs: 3, agreement: 2 / 3, wrong: [{ better: 2, worse: 3 }] });
});

it("the expected scores separate strong, partial and weak matches", () => {
  const score = (id: number) => scoreFrom(expectedValues(ALL[id - 1])).score;
  for (const strong of [1, 2, 3]) for (const partial of [4, 5, 6]) expect(score(strong)).toBeGreaterThan(score(partial));
  for (const partial of [4, 5, 6]) for (const weak of [7, 9]) expect(score(partial)).toBeGreaterThan(score(weak));
});
