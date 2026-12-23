// Interview scores and score labels (no AI, no database). The CV Match score is in match-score.ts.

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
