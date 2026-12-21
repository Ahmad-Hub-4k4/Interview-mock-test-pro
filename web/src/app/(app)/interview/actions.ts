"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generateJson } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { QUESTIONS_PER_INTERVIEW } from "@/lib/constants";
import { firstError, type FormState } from "@/lib/form-state";
import { checkAiLimit, recordAiUsage } from "@/lib/limits";
import { mockEvaluation, mockQuestions } from "@/lib/mock-ai";
import { evaluationPrompt, questionSetPrompt } from "@/lib/prompts";
import { AnswerSchema, EvaluationSchema, InterviewStartSchema, QuestionSetSchema, type MatchResult } from "@/lib/schemas";
import { averageScore, rubricToScore } from "@/lib/scoring";

// Create a session and its 5 questions (one AI call). Questions focus on missing skills when started from a match.
export async function startInterview(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const parsed = InterviewStartSchema.safeParse({
    role: formData.get("role"),
    difficulty: formData.get("difficulty"),
    interview_type: formData.get("interview_type"),
    match_id: formData.get("match_id") || null,
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const input = parsed.data;

  const limitMessage = await checkAiLimit(supabase, user.id, "interview_start");
  if (limitMessage) return { error: limitMessage };

  let focusSkills: string[] = [];
  if (input.match_id) {
    const { data: match } = await supabase.from("match_results").select("result").eq("id", input.match_id).single();
    const r = match?.result as MatchResult | undefined;
    focusSkills = [...(r?.missing_skills ?? []), ...(r?.nice_missing ?? [])].slice(0, 6);
  }

  let questions;
  try {
    await recordAiUsage(supabase, "interview_start");
    const prompt = questionSetPrompt({
      role: input.role,
      difficulty: input.difficulty,
      interviewType: input.interview_type,
      count: QUESTIONS_PER_INTERVIEW,
      focusSkills,
    });
    const set = await generateJson(prompt, QuestionSetSchema, () =>
      mockQuestions(input.role, QUESTIONS_PER_INTERVIEW, focusSkills),
    );
    questions = set.questions.slice(0, QUESTIONS_PER_INTERVIEW);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not create questions." };
  }

  const { data: session, error } = await supabase.from("interview_sessions").insert(input).select("id").single();
  if (error || !session) return { error: "Could not save the interview. Please try again." };

  const { error: qError } = await supabase.from("interview_questions").insert(
    questions.map((q, i) => ({
      session_id: session.id,
      position: i + 1,
      question: q.question,
      skills_tested: q.skills_tested,
      hint: q.hint,
    })),
  );
  if (qError) return { error: "Could not save the questions. Please try again." };

  redirect(`/interview/${session.id}`);
}

// Evaluate one answer with the rubric. When the last question is answered, finish the session.
export async function submitAnswer(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const parsed = AnswerSchema.safeParse({ question_id: formData.get("question_id"), answer: formData.get("answer") });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const { data: q } = await supabase
    .from("interview_questions")
    .select("id, session_id, question, answer, interview_sessions(role)")
    .eq("id", parsed.data.question_id)
    .single();
  if (!q) return { error: "Question not found." };
  if (q.answer) return { error: "This question is already answered." };

  const limitMessage = await checkAiLimit(supabase, user.id, "interview_eval");
  if (limitMessage) return { error: limitMessage };

  const { data: profile } = await supabase.from("profiles").select("feedback_language").eq("id", user.id).single();
  const session = q.interview_sessions as unknown as { role: string } | null;

  let evaluation;
  try {
    await recordAiUsage(supabase, "interview_eval");
    const prompt = evaluationPrompt({
      role: session?.role ?? "Candidate",
      question: q.question,
      answer: parsed.data.answer,
      language: profile?.feedback_language === "roman_urdu" ? "roman_urdu" : "en",
    });
    evaluation = await generateJson(prompt, EvaluationSchema, () => mockEvaluation(parsed.data.answer));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Evaluation failed." };
  }

  await supabase
    .from("interview_questions")
    .update({
      answer: parsed.data.answer,
      evaluation,
      score: rubricToScore(evaluation.scores),
      answered_at: new Date().toISOString(),
    })
    .eq("id", q.id);

  // Finish the session if every question now has a score.
  const { data: all } = await supabase.from("interview_questions").select("score").eq("session_id", q.session_id);
  if (all && all.every((row) => row.score !== null)) {
    await supabase
      .from("interview_sessions")
      .update({
        status: "completed",
        overall_score: averageScore(all.map((row) => row.score)),
        completed_at: new Date().toISOString(),
      })
      .eq("id", q.session_id);
  }

  revalidatePath(`/interview/${q.session_id}`);
  return { success: "Answer evaluated." };
}
