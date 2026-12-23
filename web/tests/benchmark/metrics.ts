// Compares the app's answers with the labels. No AI here, so a report can be made again for free.
import { mainName, namesSkill, WEIGHTS, type PartKey, type ScoreResult, type Status } from "@/lib/match-score";
import type { CompareAi } from "@/lib/schemas";
import { RATINGS } from "./ratings";
import { expectedValues, scoreFrom, type Case } from "./types";

// What the runner saves for each run of a case. `score` is null if the app refused to give a score.
export type Run = { id: number; run: number; models: string[]; seconds: number; refused?: string[]; error?: string; ai?: CompareAi; score?: ScoreResult | null };

const sameSkill = (a: string, b: string) => mainName(a) === mainName(b) || namesSkill(a, b) || namesSkill(b, a);
const ratio = (a: number, b: number) => (b ? a / b : null);

export type Pair = { id: number; name: string; expected: Status; got: Status | "missed"; quote: string | null };

// One line per labelled requirement, plus the requirements that the AI added on its own.
export function pairUp(c: Case, score: ScoreResult) {
  const left = [...score.requirements];
  const pairs: Pair[] = c.requirements.map((label) => {
    const exact = left.findIndex((r) => mainName(r.name) === mainName(label.name));
    const index = exact >= 0 ? exact : left.findIndex((r) => sameSkill(r.name, label.name));
    const found = index >= 0 ? left.splice(index, 1)[0] : null;
    return { id: c.id, name: label.name, expected: label.status, got: found?.status ?? "missed", quote: found?.quote ?? null };
  });
  return { pairs, extra: left.map((r) => ({ id: c.id, name: r.name, got: r.status, quote: r.quote })) };
}

const earns = (status: Status | "missed") => status === "met" || status === "partly";

export function measure(cases: Case[], runs: Run[]) {
  const first = cases.flatMap((c) => {
    const run = runs.find((r) => r.id === c.id && r.run === 1);
    return run?.score ? [{ c, score: run.score, ai: run.ai! }] : [];
  });
  const matched = first.map(({ c, score }) => pairUp(c, score));
  const pairs = matched.flatMap((m) => m.pairs);
  const extra = matched.flatMap((m) => m.extra);

  const falseMatches = [...pairs.filter((p) => earns(p.got) && p.expected === "not_found"), ...extra.filter((e) => earns(e.got))];
  const given = pairs.filter((p) => earns(p.got)).length + extra.filter((e) => earns(e.got)).length;
  const deserved = pairs.filter((p) => earns(p.expected));
  const labelled = pairs.length;
  const read = pairs.filter((p) => p.got !== "missed").length;

  const scores = first.map(({ c, score }) => {
    const expected = scoreFrom(expectedValues(c)).score;
    return { id: c.id, expected, got: score.score, error: Math.abs(score.score - expected) };
  });
  const rejected = first.flatMap(({ c, score, ai }) =>
    ai.requirements
      .filter((r) => r.quote && r.status !== "not_found")
      .filter((r) => score.requirements.some((s) => s.name === r.name && s.note.startsWith("The suggested evidence")))
      .map((r) => ({ id: c.id, name: r.name, quote: r.quote })),
  );

  return {
    cases: first.length,
    failed: cases.filter((c) => !first.some((f) => f.c.id === c.id)).map((c) => c.id),
    precision: ratio(given - falseMatches.length, given),
    recall: ratio(deserved.filter((p) => earns(p.got)).length, deserved.length),
    falseMatches,
    falseMatchRate: ratio(falseMatches.length, given),
    exactStatus: ratio(pairs.filter((p) => p.got === p.expected).length, labelled),
    requirementRecall: ratio(read, labelled),
    requirementPrecision: ratio(read, read + extra.length),
    extra,
    wrong: pairs.filter((p) => p.got !== p.expected),
    rejected,
    scores,
    averageError: ratio(scores.reduce((sum, s) => sum + s.error, 0), scores.length),
    largestError: scores.length ? Math.max(...scores.map((s) => s.error)) : null,
  };
}

// Does the score follow the owner's ratings? Compares every two cases with different ratings: the better one must score higher.
const ORDER = ["weak", "medium", "strong"];
export function ratingAgreement(scores: { id: number; got: number }[], ratings: Record<number, string> = RATINGS) {
  const rank = (id: number) => ORDER.indexOf(ratings[id]);
  const pairs = scores.flatMap((a) => scores.filter((b) => rank(a.id) > rank(b.id)).map((b) => ({ better: a, worse: b })));
  const wrong = pairs.filter((p) => p.better.got <= p.worse.got).map((p) => ({ better: p.better.id, worse: p.worse.id }));
  return { pairs: pairs.length, agreement: ratio(pairs.length - wrong.length, pairs.length), wrong };
}

// Other weights, calculated from the same answers. This needs no new AI requests.
export const OTHER_WEIGHTS: Record<string, typeof WEIGHTS> = {
  "Current (50/15/15/10/10)": WEIGHTS,
  "Skills first (60/15/10/5/10)": { required: 60, experience: 15, projects: 10, education: 5, preferred: 10 },
  "More even (40/20/20/10/10)": { required: 40, experience: 20, projects: 20, education: 10, preferred: 10 },
};

export function scoresWithWeights(score: ScoreResult) {
  const values: Record<PartKey, number | null> = { required: null, experience: null, projects: null, education: null, preferred: null };
  for (const part of score.parts) values[part.key] = part.value;
  return Object.fromEntries(Object.entries(OTHER_WEIGHTS).map(([name, weights]) => [name, scoreFrom(values, weights).score]));
}
