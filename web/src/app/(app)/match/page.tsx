import Link from "next/link";
import { Card, AiNotice, EmptyState, PageTitle, ScoreBadge, formatDate } from "@/components/ui";
import { isAiConfigured } from "@/lib/ai/client";
import { requireUser } from "@/lib/auth";
import { unwrap } from "@/lib/db";
import { MatchForm } from "./MatchForm";

export default async function MatchPage() {
  const { supabase } = await requireUser();
  const [cvs, matches] = await Promise.all([
    supabase.from("cv_documents").select("id, file_name").order("created_at", { ascending: false }).limit(5).then(unwrap),
    supabase
      .from("match_results")
      .select("id, job_title, company, score, created_at")
      .order("created_at", { ascending: false })
      .limit(20)
      .then(unwrap),
  ]);

  return (
    <>
      <PageTitle title="CV vs Job Match" subtitle="See how well your CV fits a job and what to improve." />
      <AiNotice show={!isAiConfigured()} />

      <Card className="mb-8">
        <MatchForm savedCvs={cvs} />
      </Card>

      <h2 className="mb-3 text-lg font-semibold">Past matches</h2>
      {matches.length === 0 ? (
        <EmptyState text="No matches yet. Your results will appear here." />
      ) : (
        <ul className="space-y-2">
          {matches.map((m) => (
            <li key={m.id}>
              <Link
                href={`/match/${m.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white p-4 hover:border-accent"
              >
                <div>
                  <p className="font-medium">{m.job_title || "Untitled job"}</p>
                  <p className="text-sm text-muted">
                    {m.company ? `${m.company} · ` : ""}
                    {formatDate(m.created_at)}
                  </p>
                </div>
                <ScoreBadge score={m.score} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
