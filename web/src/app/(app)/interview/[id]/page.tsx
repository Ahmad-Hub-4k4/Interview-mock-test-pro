import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageTitle, ScoreBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { isUuid, unwrap } from "@/lib/db";
import type { Evaluation } from "@/lib/schemas";
import { averageScore } from "@/lib/scoring";
import { AnswerForm } from "./AnswerForm";

const CRITERIA: { key: keyof Evaluation["scores"]; label: string }[] = [
  { key: "relevance", label: "Relevance" },
  { key: "accuracy", label: "Accuracy" },
  { key: "structure", label: "Structure" },
  { key: "depth", label: "Depth" },
  { key: "communication", label: "Communication" },
];

type Question = {
  id: string;
  position: number;
  question: string;
  skills_tested: string[];
  hint: string | null;
  answer: string | null;
  evaluation: Evaluation | null;
  score: number | null;
};

export default async function InterviewSessionPage(props: PageProps<"/interview/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();

  if (!isUuid(id)) notFound();
  const [session, rows] = await Promise.all([
    supabase.from("interview_sessions").select("id, role, difficulty, interview_type, status, overall_score").eq("id", id).maybeSingle().then(unwrap),
    supabase
      .from("interview_questions")
      .select("id, position, question, skills_tested, hint, answer, evaluation, score")
      .eq("session_id", id)
      .order("position")
      .then(unwrap),
  ]);
  if (!session) notFound();

  const questions = rows as Question[];
  const current = questions.find((q) => !q.answer);
  const answered = questions.filter((q) => q.answer);
  const done = questions.length > 0 && !current;

  return (
    <>
      <Link href="/interview" className="text-sm text-accent hover:underline">
        ← All interviews
      </Link>
      <PageTitle
        title={session.role}
        subtitle={`${session.interview_type} · ${session.difficulty} · ${answered.length} of ${questions.length} answered`}
      />

      {done && <FinalReport overall={session.overall_score ?? averageScore(questions.map((q) => q.score))} questions={questions} />}

      {current && (
        <Card className="mb-6 border-accent">
          <p className="text-sm font-semibold text-accent">
            Question {current.position} of {questions.length}
          </p>
          <p className="mt-2 text-lg font-medium">{current.question}</p>
          {current.hint && (
            <details className="mt-2 text-sm text-muted">
              <summary className="cursor-pointer">Show hint</summary>
              <p className="mt-1">{current.hint}</p>
            </details>
          )}
          <div className="mt-4">
            {/* key resets the form when the next question appears */}
            <AnswerForm key={current.id} questionId={current.id} />
          </div>
        </Card>
      )}

      {answered.length > 0 && <h2 className="mb-3 text-lg font-semibold">Feedback</h2>}
      <div className="space-y-4">
        {answered.map((q) => (
          <QuestionFeedback key={q.id} q={q} />
        ))}
      </div>
    </>
  );
}

function QuestionFeedback({ q }: { q: Question }) {
  const e = q.evaluation;
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">
          Q{q.position}. {q.question}
        </p>
        <ScoreBadge score={q.score} />
      </div>
      <p className="mt-3 whitespace-pre-wrap rounded-lg bg-page p-3 text-sm">{q.answer}</p>
      {e && (
        <div className="mt-4 space-y-4 text-sm">
          <p>{e.summary}</p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {CRITERIA.map((c) => (
              <li key={c.key} className="rounded-lg bg-brand-soft p-2 text-center">
                <span className="block text-xs text-muted">{c.label}</span>
                <span className="font-semibold">{e.scores[c.key]} / 5</span>
              </li>
            ))}
          </ul>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-1 font-semibold text-green-800">Strengths</h3>
              <ul className="list-disc space-y-1 pl-5">
                {(e.strengths.length ? e.strengths : ["No clear strengths in this answer."]).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-1 font-semibold text-red-800">Improve</h3>
              <ul className="list-disc space-y-1 pl-5">
                {e.improvements.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
          <details>
            <summary className="cursor-pointer font-semibold">Better sample answer</summary>
            <p className="mt-2 whitespace-pre-wrap">{e.better_answer}</p>
          </details>
        </div>
      )}
    </Card>
  );
}

function FinalReport({ overall, questions }: { overall: number | null; questions: Question[] }) {
  const strengths = questions.flatMap((q) => q.evaluation?.strengths.slice(0, 1) ?? []).slice(0, 3);
  const improvements = questions.flatMap((q) => q.evaluation?.improvements.slice(0, 1) ?? []).slice(0, 3);

  return (
    <Card className="mb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="text-center sm:w-40">
          <p className="text-sm text-muted">Overall score</p>
          <div className="mt-2">
            <ScoreBadge score={overall} size="lg" />
          </div>
        </div>
        <div className="grid flex-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <h2 className="mb-1 font-semibold">Top strengths</h2>
            <ul className="list-disc space-y-1 pl-5">
              {strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-1 font-semibold">Focus next on</h2>
            <ul className="list-disc space-y-1 pl-5">
              {improvements.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <Link href="/interview" className="mt-4 inline-block font-medium text-accent hover:underline">
        Start another interview →
      </Link>
    </Card>
  );
}
