"use server";

import { redirect } from "next/navigation";
import { isAiConfigured } from "@/lib/ai/client";
import { compareWithJob } from "@/lib/ai/cv";
import { AI_MESSAGES, aiErrorMessage } from "@/lib/ai/errors";
import { requireUser } from "@/lib/auth";
import { DB_ERROR, isUuid } from "@/lib/db";
import { firstError, type FormState } from "@/lib/form-state";
import { beginStart, recordSuccess } from "@/lib/limits";
import { scoreMatch, type CheckedRequirement } from "@/lib/match-score";
import { CvDetailsSchema, MatchInputSchema, type MatchResult } from "@/lib/schemas";

// Form action: on an error, give the typed text back so the user does not have to paste it again.
export async function analyzeMatch(_prev: FormState, formData: FormData): Promise<FormState> {
  const error = await runMatch(formData);
  const names = ["cv_id", "job_title", "company", "job_description"];
  return { error, values: Object.fromEntries(names.map((name) => [name, String(formData.get(name) ?? "")])) };
}

// Steps: validate -> load the reviewed CV -> check limits -> AI suggests evidence -> code checks it and scores -> save.
// Returns an error message, or opens the result page.
async function runMatch(formData: FormData): Promise<string> {
  const { supabase, user } = await requireUser();

  const input = MatchInputSchema.safeParse({
    job_title: formData.get("job_title") ?? "",
    company: formData.get("company") ?? "",
    job_description: formData.get("job_description") ?? "",
  });
  if (!input.success) return firstError(input.error);
  if (!isAiConfigured()) return AI_MESSAGES.not_configured;

  const cvId = formData.get("cv_id");
  if (!isUuid(cvId)) return "Choose a CV first.";
  const { data: cv, error: cvError } = await supabase
    .from("cv_documents")
    .select("extracted_text, parsed, reviewed_at, text_source")
    .eq("id", cvId)
    .maybeSingle();
  if (cvError) return DB_ERROR;
  if (!cv) return "Saved CV not found. Please upload it again.";
  const details = CvDetailsSchema.safeParse(cv.parsed);
  if (!cv.reviewed_at || !details.success) return "Check your CV details first. Press Review beside your CV.";

  try {
    const limitMessage = await beginStart(supabase, user.id, "cv_match");
    if (limitMessage) return limitMessage;
  } catch {
    return DB_ERROR;
  }

  let ai;
  try {
    ai = await compareWithJob(cv.extracted_text, details.data, input.data.job_description);
  } catch (e) {
    return aiErrorMessage(e);
  }

  const score = scoreMatch(ai, cv.extracted_text, input.data.job_description, details.data);
  if (!score) {
    return "Not enough information: we found no clear required skills in this job description, so there is no fair score. Paste the full job post. This try did not use your monthly limit.";
  }

  const names = (test: (r: CheckedRequirement) => boolean) => score.requirements.filter(test).map((r) => r.name);
  const result: MatchResult = {
    summary: ai.summary,
    cv_tips: ai.cv_tips,
    matched_skills: names((r) => r.status === "met"),
    missing_skills: names((r) => r.kind === "required" && r.status === "not_found"),
    nice_missing: names((r) => r.kind === "preferred" && r.status === "not_found"),
    details: { ...score, from_scan: cv.text_source === "scan" },
  };

  const { data: match, error } = await supabase
    .from("match_results")
    .insert({ ...input.data, cv_id: cvId, score: score.score, result })
    .select("id")
    .single();
  if (error || !match) return "Could not save the result. Please try again.";
  await recordSuccess(supabase, "cv_match");

  redirect(`/match/${match.id}`);
}
