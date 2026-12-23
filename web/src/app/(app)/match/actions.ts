"use server";

import { redirect } from "next/navigation";
import { generateJson, isAiConfigured } from "@/lib/ai/client";
import { AI_MESSAGES, aiErrorMessage } from "@/lib/ai/errors";
import { requireUser } from "@/lib/auth";
import { MAX_CV_BYTES, MAX_CV_MB } from "@/lib/constants";
import { cvFileType, extractCvText } from "@/lib/cv-text";
import { DB_ERROR } from "@/lib/db";
import { firstError, type FormState } from "@/lib/form-state";
import { beginStart, recordSuccess } from "@/lib/limits";
import { matchPrompt } from "@/lib/prompts";
import { MatchAiSchema, MatchInputSchema, type MatchResult } from "@/lib/schemas";
import { computeMatch } from "@/lib/scoring";

// Form action: on an error, give the typed text back so the user does not have to paste it again.
export async function analyzeMatch(_prev: FormState, formData: FormData): Promise<FormState> {
  const error = await runMatch(formData);
  const text = (name: string) => String(formData.get(name) ?? "");
  return {
    error,
    values: { job_title: text("job_title"), company: text("company"), job_description: text("job_description") },
  };
}

// Steps: validate -> check limits -> get CV text (new upload or saved CV) -> AI -> compute score -> save.
// Returns an error message, or opens the result page.
async function runMatch(formData: FormData): Promise<string> {
  const { supabase, user } = await requireUser();

  const input = MatchInputSchema.safeParse({
    job_title: formData.get("job_title") ?? "",
    company: formData.get("company") ?? "",
    job_description: formData.get("job_description") ?? "",
  });
  if (!input.success) return firstError(input.error);
  if (!isAiConfigured()) return AI_MESSAGES.not_configured; // before saving anything

  try {
    const limitMessage = await beginStart(supabase, user.id, "cv_match");
    if (limitMessage) return limitMessage;
  } catch {
    return DB_ERROR;
  }

  // 1. CV text: from a new file, or from a CV saved earlier.
  const file = formData.get("cv_file");
  const savedCvId = String(formData.get("saved_cv_id") ?? "");
  let cvId: string;
  let cvText: string;

  if (file instanceof File && file.size > 0) {
    const type = cvFileType(file);
    if (!type) return "Upload a PDF or DOCX file.";
    if (file.size > MAX_CV_BYTES) return `File is too large (max ${MAX_CV_MB} MB).`;

    try {
      cvText = await extractCvText(file);
    } catch {
      return "We could not read this file. Try another PDF or a DOCX.";
    }
    if (cvText.length < 100) {
      return "We couldn't read text from this CV. If it is a scanned image, upload a text PDF or DOCX.";
    }

    const path = `${user.id}/${crypto.randomUUID()}.${type}`;
    const upload = await supabase.storage.from("cvs").upload(path, file, { contentType: file.type });
    if (upload.error) return "Could not save your CV. Please try again.";

    const { data: cv, error } = await supabase
      .from("cv_documents")
      .insert({ file_path: path, file_name: file.name.slice(0, 200), extracted_text: cvText })
      .select("id")
      .single();
    if (error || !cv) return "Could not save your CV. Please try again.";
    cvId = cv.id;
  } else if (savedCvId) {
    const { data: cv, error } = await supabase
      .from("cv_documents")
      .select("id, extracted_text")
      .eq("id", savedCvId)
      .maybeSingle();
    if (error) return DB_ERROR;
    if (!cv) return "Saved CV not found. Please upload it again.";
    cvId = cv.id;
    cvText = cv.extracted_text;
  } else {
    return "Upload your CV or choose a saved one.";
  }

  // 2. AI analysis + our own score.
  let ai;
  try {
    ai = await generateJson(matchPrompt(cvText, input.data.job_description), MatchAiSchema);
  } catch (e) {
    return aiErrorMessage(e);
  }

  const computed = computeMatch({
    cvSkills: ai.cv_skills,
    matchedSkills: ai.matched_skills,
    requiredSkills: ai.required_skills,
    niceToHaveSkills: ai.nice_to_have_skills,
  });
  const result: MatchResult = {
    ...ai,
    matched_skills: computed.matched,
    missing_skills: computed.missing,
    nice_missing: computed.niceMissing,
  };

  // 3. Save and open the result page.
  const { data: match, error } = await supabase
    .from("match_results")
    .insert({ ...input.data, cv_id: cvId, score: computed.score, result })
    .select("id")
    .single();
  if (error || !match) return "Could not save the result. Please try again.";
  await recordSuccess(supabase, "cv_match");

  redirect(`/match/${match.id}`);
}
