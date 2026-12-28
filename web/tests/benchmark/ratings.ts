// The owner's own rating of each CV and job, given before seeing any score (2026-12-23).
// Kept in its own file, so the case files do not change.
export type Rating = "weak" | "medium" | "strong";
export const RATINGS: Record<number, Rating> = {
  1: "strong", 2: "strong", 3: "strong", 4: "weak", 5: "medium",
  6: "weak", 7: "weak", 8: "medium", 9: "weak", 10: "medium",
  11: "strong", 12: "medium", 13: "medium", 14: "medium", 15: "medium",
  16: "medium", 17: "strong", 18: "medium", 19: "medium", 20: "strong",
};
