// Rule-based "next suggested actions" for the dashboard (no AI call).

type SuggestionInput = {
  matchCount: number;
  lastMatch: { id: string; score: number; missing: string[] } | null;
  interviewCount: number;
  lastInterviewScore: number | null;
  applicationCount: number;
  deadlinesThisWeek: number;
};

export type Suggestion = { text: string; href: string };

export function suggestNextActions(input: SuggestionInput): Suggestion[] {
  const list: Suggestion[] = [];

  if (input.matchCount === 0) {
    list.push({ text: "Upload your CV and compare it with a job you want.", href: "/match" });
  }
  if (input.lastMatch && input.lastMatch.missing.length > 0) {
    const skills = input.lastMatch.missing.slice(0, 3).join(", ");
    list.push({
      text: `Your last match was missing ${skills}. Practise an interview on these skills.`,
      href: `/interview?matchId=${input.lastMatch.id}`,
    });
  }
  if (input.deadlinesThisWeek > 0) {
    const s = input.deadlinesThisWeek === 1 ? "" : "s";
    list.push({ text: `You have ${input.deadlinesThisWeek} application deadline${s} in the next 7 days.`, href: "/tracker" });
  }
  if (input.interviewCount === 0 && input.matchCount > 0 && !input.lastMatch?.missing.length) {
    list.push({ text: "Try your first mock interview.", href: "/interview" });
  }
  if (input.lastInterviewScore !== null && input.lastInterviewScore < 60) {
    list.push({ text: "Your last interview scored below 60. Review the feedback and try again.", href: "/interview" });
  }
  if (input.applicationCount === 0 && input.matchCount > 0) {
    list.push({ text: "Start tracking the jobs you apply to.", href: "/tracker" });
  }

  return list.slice(0, 3);
}
