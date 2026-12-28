import Link from "next/link";
import { Card, AiNotice, EmptyState, PageTitle, ScoreBadge, formatDate } from "@/components/ui";
import { isAiConfigured } from "@/lib/ai/client";
import { requireUser } from "@/lib/auth";
import { unwrap } from "@/lib/db";
import { MatchForm, UploadForm } from "./MatchForm";

export default async function MatchPage(props: PageProps<"/match">) {
  const { cv: selected } = await props.searchParams;
  const { supabase } = await requireUser();
  const [cvs, matches] = await Promise.all([
    supabase
      .from("cv_documents")
      .select("id, file_name, reviewed_at, text_source")
      .order("created_at", { ascending: false })
      .limit(10)
      .then(unwrap),
    supabase
      .from("match_results")
      .select("id, job_title, company, score, created_at, new_score:result->details->score")
      .order("created_at", { ascending: false })
      .limit(20)
      .then(unwrap),
  ]);
  const reviewed = cvs.filter((cv) => cv.reviewed_at);
  const selectedId = (reviewed.find((cv) => cv.id === selected) ?? reviewed[0])?.id;

  return (
    <>
      <PageTitle title="CV vs Job Match" subtitle="See how well your CV fits a job, with proof from your own CV." />
      <AiNotice show={!isAiConfigured()} />

      <Card className="mb-6">
        <h2 className="mb-3 text-lg font-semibold">1. Your CV</h2>
        {cvs.length > 0 && (
          <ul className="mb-5 divide-y divide-line rounded-lg border border-line">
            {cvs.map((cv) => (
              <li key={cv.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{cv.file_name}</span>
                  <span className={cv.reviewed_at ? "text-green-800" : "text-amber-800"}>
                    {cv.reviewed_at ? "Reviewed" : "Needs your review"}
                    {cv.text_source === "scan" && " · read from a scan"}
                  </span>
                </span>
                <Link href={`/match/cv/${cv.id}`} className="shrink-0 font-medium text-accent hover:underline">
                  {cv.reviewed_at ? "Edit" : "Review"}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <UploadForm />
      </Card>

      <Card className="mb-8">
        <h2 className="mb-3 text-lg font-semibold">2. The job</h2>
        {selectedId ? (
          <MatchForm key={selectedId} cvs={reviewed} selectedId={selectedId} />
        ) : (
          <p className="text-muted">Upload a CV and check its details first. Then you can compare it with a job here.</p>
        )}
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
                    {m.new_score === null && " · old scoring method"}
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
