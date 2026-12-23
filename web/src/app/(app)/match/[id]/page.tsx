import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageTitle, ScoreBadge, SkillChips, formatDate } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { isUuid, unwrap } from "@/lib/db";
import type { MatchResult } from "@/lib/schemas";
import { scoreLabel } from "@/lib/scoring";
import { saveMatchToTracker } from "@/app/(app)/tracker/actions";
import { ScoreBreakdown } from "./ScoreBreakdown";

export default async function MatchResultPage(props: PageProps<"/match/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  if (!isUuid(id)) notFound();
  const match = await supabase
    .from("match_results")
    .select("id, job_title, company, score, result, created_at")
    .eq("id", id)
    .maybeSingle()
    .then(unwrap);
  if (!match) notFound();

  const r = match.result as MatchResult;

  return (
    <>
      <Link href="/match" className="text-sm text-accent hover:underline">
        ← All matches
      </Link>
      <PageTitle
        title={match.job_title || "Match result"}
        subtitle={`${match.company ? match.company + " · " : ""}${formatDate(match.created_at)}`}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="text-center">
          <p className="text-sm text-muted">Match score</p>
          <div className="my-3">
            <ScoreBadge score={match.score} size="lg" />
          </div>
          <p className="font-medium">{scoreLabel(match.score)}</p>
          {r.details && (
            <p className="mt-1 text-sm text-muted">
              {r.details.raw} of {r.details.applicable} points
            </p>
          )}
          <div className="mt-6 flex flex-col gap-2">
            <Link
              href={`/interview?matchId=${match.id}`}
              className="rounded-lg bg-brand px-4 py-2.5 font-medium text-white hover:bg-brand/90"
            >
              Practise interview for this job
            </Link>
            <form action={saveMatchToTracker.bind(null, match.id)}>
              <button className="w-full rounded-lg border border-line px-4 py-2.5 font-medium hover:bg-brand-soft">
                Save to tracker
              </button>
            </form>
          </div>
        </Card>

        <Card className="space-y-5 lg:col-span-2">
          <p>{r.summary}</p>
          <div>
            <h2 className="mb-2 font-semibold">Matched skills</h2>
            <SkillChips skills={r.matched_skills} tone="good" />
          </div>
          <div>
            <h2 className="mb-2 font-semibold">Missing required skills</h2>
            <SkillChips skills={r.missing_skills} tone="bad" />
          </div>
          <div>
            <h2 className="mb-2 font-semibold">Missing nice-to-have skills</h2>
            <SkillChips skills={r.nice_missing ?? []} tone="neutral" />
          </div>
        </Card>

        {r.details && <ScoreBreakdown details={r.details} />}

        <Card className="lg:col-span-3">
          <h2 className="mb-3 font-semibold">How to improve your CV for this job</h2>
          <ol className="list-decimal space-y-2 pl-5">
            {r.cv_tips.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-muted">
            {r.details
              ? "AI wrote these tips and can make mistakes. Add only skills that you really have."
              : "Old scoring method: 80% required skills, 20% nice-to-have, without checked quotes. Do not compare this score with newer ones."}
          </p>
        </Card>
      </div>
    </>
  );
}
