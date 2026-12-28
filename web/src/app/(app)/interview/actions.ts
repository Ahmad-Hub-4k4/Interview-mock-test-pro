"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generateJson, isAiConfigured } from "@/lib/ai/client";
import { AI_MESSAGES, aiErrorMessage } from "@/lib/ai/errors";
import { requireUser, type AppSupabase } from "@/lib/auth";
import { QUESTIONS_PER_INTERVIEW } from "@/lib/constants";
import { DB_ERROR, throwIfError, unwrap } from "@/lib/db";
import { firstError, type FormState } from "@/lib/form-state";
import { beginAttempt, beginStart, recordSuccess } from "@/lib/limits";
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
  if (!isAiConfigured()) return { error: AI_MESSAGES.not_configured };

  let focusSkills: string[] = [];
  try {
    const limitMessage = await beginStart(supabase, user.id, "interview_start");
    if (limitMessage) return { error: limitMessage };

    if (input.match_id) {
      const match = unwrap(await supabase.from("match_results").select("result").eq("id", input.match_id).maybeSingle());
      const r = match?.result as MatchResult | undefined;
      focusSkills = [...(r?.missing_skills ?? []), ...(r?.nice_missing ?? [])].slice(0, 6);
    }
  } catch {
    return { error: DB_ERROR };
  }

  let questions;
  try {
    const prompt = questionSetPrompt({
      role: input.role,
      difficulty: input.difficulty,
      interviewType: input.interview_type,
      count: QUESTIONS_PER_INTERVIEW,
      focusSkills,
    });
    const set = await generateJson(prompt, QuestionSetSchema);
    questions = set.questions.slice(0, QUESTIONS_PER_INTERVIEW);
  } catch (e) {
    return { error: aiErrorMessage(e) };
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
  if (qError) {
    await supabase.from("interview_sessions").delete().eq("id", session.id); // do not leave an empty interview
    return { error: "Could not save the questions. Please try again." };
  }
  await recordSuccess(supabase, "interview_start");

  redirect(`/interview/${session.id}`);
}

// Form action: on an error, give the typed answer back so it is not lost.
export async function submitAnswer(_prev: FormState, formData: FormData): Promise<FormState> {
  const error = await evaluateAnswer(formData);
  return error ? { error, values: { answer: String(formData.get("answer") ?? "") } } : { success: "Answer evaluated." };
}

// Evaluate one answer with the rubric and save it. Returns an error message, or null when saved.
async function evaluateAnswer(formData: FormData): Promise<string | null> {
  const { supabase, user } = await requireUser();
  const parsed = AnswerSchema.safeParse({ question_id: formData.get("question_id"), answer: formData.get("answer") });
  if (!parsed.success) return firstError(parsed.error);
  const { question_id, answer } = parsed.data;
  if (!isAiConfigured()) return AI_MESSAGES.not_configured;

  let q, profile;
  try {
    q = unwrap(
      await supabase
        .from("interview_questions")
        .select("id, session_id, question, answer, interview_sessions(role)")
        .eq("id", question_id)
        .maybeSingle(),
    );
    if (!q) return "Question not found.";
    if (q.answer) return "This question is already answered.";
    profile = unwrap(await supabase.from("profiles").select("feedback_language").eq("id", user.id).maybeSingle());

    const limitMessage = await beginAttempt(supabase, "answer_attempt");
    if (limitMessage) return limitMessage;
  } catch {
    return DB_ERROR;
  }

  const session = q.interview_sessions as unknown as { role: string } | null;
  let evaluation;
  try {
    const prompt = evaluationPrompt({
      role: session?.role ?? "Candidate",
      question: q.question,
      answer,
      language: profile?.feedback_language === "roman_urdu" ? "roman_urdu" : "en",
    });
    evaluation = await generateJson(prompt, EvaluationSchema);
  } catch (e) {
    return aiErrorMessage(e);
  }

  try {
    // "answer is null" means a double click cannot overwrite an answer that is already saved.
    const saved = unwrap(
      await supabase
        .from("interview_questions")
        .update({ answer, evaluation, score: rubricToScore(evaluation.scores), answered_at: new Date().toISOString() })
        .eq("id", q.id)
        .is("answer", null)
        .select("id"),
    );
    if (saved.length === 0) return "This question is already answered.";
  } catch {
    return "Your answer could not be saved. Please try again.";
  }

  try {
    await finishIfComplete(supabase, q.session_id);
  } catch {
    return "Your answer was saved, but the final report was not. Please refresh the page.";
  }
  revalidatePath(`/interview/${q.session_id}`);
  return null;
}

// When every question has a score, close the session and save the overall score.
async function finishIfComplete(supabase: AppSupabase, sessionId: string) {
  const rows = unwrap(await supabase.from("interview_questions").select("score").eq("session_id", sessionId));
  if (rows.some((row) => row.score === null)) return;

  const { error } = await supabase
    .from("interview_sessions")
    .update({
      status: "completed",
      overall_score: averageScore(rows.map((row) => row.score)),
      completed_at: new Date().toISOString(),
    })
    .eq("id", sessionId);
  throwIfError(error);
}
