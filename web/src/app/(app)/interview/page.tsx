import Link from "next/link";
import { Card, DemoNotice, EmptyState, PageTitle, ScoreBadge, formatDate } from "@/components/ui";
import { isAiConfigured } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { StartForm } from "./StartForm";

export default async function InterviewPage(props: PageProps<"/interview">) {
  const { matchId } = await props.searchParams;
  const { supabase, user } = await requireUser();

  const [{ data: sessions }, { data: profile }, { data: match }] = await Promise.all([
    supabase
      .from("interview_sessions")
      .select("id, role, difficulty, interview_type, status, overall_score, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.from("profiles").select("target_role").eq("id", user.id).single(),
    typeof matchId === "string"
      ? supabase.from("match_results").select("id, job_title, company").eq("id", matchId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <>
      <PageTitle title="AI Mock Interview" subtitle="5 questions, scored with a clear rubric, saved to your history." />
      <DemoNotice show={!isAiConfigured()} />

      <Card className="mb-8">
        <StartForm
          defaultRole={match?.job_title || profile?.target_role || ""}
          matchId={match?.id ?? null}
          matchLabel={match ? [match.job_title, match.company].filter(Boolean).join(" at ") || "Untitled job" : null}
        />
      </Card>

      <h2 className="mb-3 text-lg font-semibold">Interview history</h2>
      {!sessions?.length ? (
        <EmptyState text="No interviews yet." />
      ) : (
        <ul className="space-y-2">
          {sessions.map((s) => (
            <li key={s.id}>
              <Link
                href={`/interview/${s.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white p-4 hover:border-accent"
              >
                <div>
                  <p className="font-medium">{s.role}</p>
                  <p className="text-sm text-muted">
                    {s.interview_type} · {s.difficulty} · {formatDate(s.created_at)}
                  </p>
                </div>
                {s.status === "completed" ? (
                  <ScoreBadge score={s.overall_score} />
                ) : (
                  <span className="text-sm font-medium text-accent">Continue →</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
