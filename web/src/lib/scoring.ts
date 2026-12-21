// Pure scoring functions (no AI, no database) so they are easy to test.

const ALIASES: Record<string, string> = {
  js: "javascript",
  ts: "typescript",
  reactjs: "react",
  "react js": "react",
  nodejs: "node",
  "node js": "node",
  postgresql: "postgres",
  "ms excel": "excel",
  "microsoft excel": "excel",
  ml: "machine learning",
};

// "React.js " -> "react", "Node.JS" -> "node"
export function normalizeSkill(skill: string): string {
  const s = skill
    .toLowerCase()
    .replace(/\.js\b/g, " js")
    .replace(/[^a-z0-9+#\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return ALIASES[s] ?? s;
}

function uniqueByNormalized(list: string[]): string[] {
  const seen = new Set<string>();
  return list.filter((item) => {
    const key = normalizeSkill(item);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

type MatchInput = {
  cvSkills: string[];
  matchedSkills: string[];
  requiredSkills: string[];
  niceToHaveSkills: string[];
};

// CV-match score (0-100). We do NOT trust the model's own number.
// A job skill counts as "covered" if the AI marked it matched OR it appears in the CV skills.
// Score = 80% weight on required skills + 20% on nice-to-have skills.
export function computeMatch({ cvSkills, matchedSkills, requiredSkills, niceToHaveSkills }: MatchInput) {
  const have = new Set([...cvSkills, ...matchedSkills].map(normalizeSkill));
  const required = uniqueByNormalized(requiredSkills);
  const nice = uniqueByNormalized(niceToHaveSkills).filter(
    (s) => !required.some((r) => normalizeSkill(r) === normalizeSkill(s)),
  );

  const covered = (s: string) => have.has(normalizeSkill(s));
  const reqMatched = required.filter(covered);
  const niceMatched = nice.filter(covered);

  const reqRatio = required.length ? reqMatched.length / required.length : null;
  const niceRatio = nice.length ? niceMatched.length / nice.length : null;

  let ratio = 0;
  if (reqRatio !== null && niceRatio !== null) ratio = 0.8 * reqRatio + 0.2 * niceRatio;
  else if (reqRatio !== null) ratio = reqRatio;
  else if (niceRatio !== null) ratio = niceRatio;

  return {
    score: Math.round(ratio * 100),
    matched: [...reqMatched, ...niceMatched],
    missing: required.filter((s) => !covered(s)),
    niceMissing: nice.filter((s) => !covered(s)),
  };
}

// Interview rubric: 5 criteria x (1-5 points) = 25 points -> 0-100.
export function rubricToScore(scores: Record<string, number>): number {
  const values = Object.values(scores);
  if (values.length === 0) return 0;
  const total = values.reduce((sum, v) => sum + v, 0);
  return Math.round((total / (values.length * 5)) * 100);
}

export function averageScore(scores: (number | null)[]): number | null {
  const valid = scores.filter((s): s is number => typeof s === "number");
  if (valid.length === 0) return null;
  return Math.round(valid.reduce((a, b) => a + b, 0) / valid.length);
}

export function scoreLabel(score: number): string {
  if (score >= 80) return "Strong";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  return "Needs work";
}
