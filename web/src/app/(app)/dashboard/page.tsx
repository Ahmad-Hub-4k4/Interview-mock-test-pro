import Link from "next/link";
import { Card, EmptyState, PageTitle, ScoreBadge, formatDate } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { APPLICATION_STATUSES } from "@/lib/constants";
import { unwrap } from "@/lib/db";
import { pkDate } from "@/lib/dates";
import type { MatchResult } from "@/lib/schemas";
import { suggestNextActions } from "@/lib/suggestions";

// Read-only summary of the user's own data. No AI calls here.
export default async function DashboardPage() {
  const { supabase, user } = await requireUser();

  const today = pkDate();
  const in7Days = pkDate(7);
  const in14Days = pkDate(14);

  const [profile, matchList, interviewList, appList] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle().then(unwrap),
    supabase.from("match_results").select("id, job_title, score, result, created_at").order("created_at", { ascending: false }).limit(10).then(unwrap),
    supabase
      .from("interview_sessions")
      .select("id, role, overall_score, completed_at")
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(10)
      .then(unwrap),
    supabase.from("applications").select("id, company, role, status, deadline").then(unwrap),
  ]);

  const statusCounts = APPLICATION_STATUSES.map((s) => ({ status: s, count: appList.filter((a) => a.status === s).length }));
  const upcoming = appList
    .filter((a) => a.deadline && a.deadline >= today && a.deadline <= in14Days && !["offer", "rejected"].includes(a.status))
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));

  const lastMatch = matchList[0];
  const suggestions = suggestNextActions({
    matchCount: matchList.length,
    lastMatch: lastMatch
      ? { id: lastMatch.id, score: lastMatch.score, missing: (lastMatch.result as MatchResult).missing_skills }
      : null,
    interviewCount: interviewList.length,
    lastInterviewScore: interviewList[0]?.overall_score ?? null,
    applicationCount: appList.length,
    deadlinesThisWeek: upcoming.filter((a) => a.deadline! <= in7Days).length,
  });

  // Scores from the old and new method are not comparable, so use only new ones when there are any.
  const isNew = (m: (typeof matchList)[number]) => Boolean((m.result as MatchResult).details);
  const newMatches = matchList.filter(isNew);
  const comparable = newMatches.length ? newMatches : matchList;
  const bestMatch = comparable.length ? Math.max(...comparable.map((m) => m.score)) : null;

  return (
    <>
      <PageTitle title={`Welcome${profile?.full_name ? `, ${profile.full_name}` : ""}`} subtitle="Your job-readiness at a glance." />

      {suggestions.length > 0 && (
        <Card className="mb-6 bg-brand-soft">
          <h2 className="mb-2 font-semibold">Next steps</h2>
          <ul className="space-y-2">
            {suggestions.map((s) => (
              <li key={s.text}>
                <Link href={s.href} className="text-accent hover:underline">
                  {s.text} →
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Latest match" value={lastMatch?.score ?? null} />
        <Stat label="Best match" value={bestMatch} />
        <Stat label="Last interview" value={interviewList[0]?.overall_score ?? null} />
        <Card className="text-center">
          <p className="text-sm text-muted">Applications</p>
          <p className="mt-1 text-2xl font-bold">{appList.length}</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold">Match score history</h2>
          <ScoreBars items={[...matchList].reverse().map((m) => ({ label: `${m.job_title || "Job"}${isNew(m) ? "" : " (old method)"}`, score: m.score }))} empty="No matches yet." />
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Interview score trend</h2>
          <ScoreBars
            items={[...interviewList].reverse().map((s) => ({ label: s.role, score: s.overall_score ?? 0 }))}
            empty="No completed interviews yet."
          />
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Applications by status</h2>
          <ul className="grid grid-cols-5 gap-2 text-center">
            {statusCounts.map((s) => (
              <li key={s.status} className="rounded-lg bg-page p-2">
                <span className="block text-xl font-bold">{s.count}</span>
                <span className="text-xs capitalize text-muted">{s.status}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Deadlines (next 14 days)</h2>
          {upcoming.length === 0 ? (
            <EmptyState text="No upcoming deadlines." href="/tracker" cta="Open tracker" />
          ) : (
            <ul className="space-y-2 text-sm">
              {upcoming.map((a) => (
                <li key={a.id} className="flex justify-between gap-2">
                  <span>
                    {a.role} at {a.company}
                  </span>
                  <span className="whitespace-nowrap font-medium">{formatDate(a.deadline!)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number | null }) {
  return (
    <Card className="text-center">
      <p className="text-sm text-muted">{label}</p>
      <div className="mt-1">
        <ScoreBadge score={value} />
      </div>
    </Card>
  );
}

// Simple horizontal bar chart with plain divs (no chart library needed).
function ScoreBars({ items, empty }: { items: { label: string; score: number }[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="text-sm">
          <div className="flex justify-between">
            <span className="truncate">{item.label}</span>
            <span className="font-medium">{item.score}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-page">
            <div className="h-2 rounded-full bg-accent" style={{ width: `${item.score}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
