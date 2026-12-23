"use server";

import { redirect } from "next/navigation";
import { generateJson, isAiConfigured } from "@/lib/ai/client";
import { AI_MESSAGES, aiErrorMessage } from "@/lib/ai/errors";
import { requireUser, type AppSupabase } from "@/lib/auth";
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
  // The browser clears the file box, so a quick retry could use an older saved CV by mistake.
  const file = formData.get("cv_file");
  const hadFile = file instanceof File && file.size > 0;
  return {
    error: hadFile ? `${error} Choose your CV file again before you retry.` : error,
    values: { job_title: text("job_title"), company: text("company"), job_description: text("job_description") },
  };
}

// Saves a new CV: the file, then its row. Returns null if it fails, and leaves nothing behind.
async function saveCv(supabase: AppSupabase, userId: string, file: File, text: string) {
  const path = `${userId}/${crypto.randomUUID()}.${cvFileType(file)}`;
  const upload = await supabase.storage.from("cvs").upload(path, file, { contentType: file.type });
  if (upload.error) return null;

  const { data, error } = await supabase
    .from("cv_documents")
    .insert({ file_path: path, file_name: file.name.slice(0, 200), extracted_text: text })
    .select("id")
    .single();
  if (error || !data) {
    await supabase.storage.from("cvs").remove([path]);
    return null;
  }
  return { id: data.id as string, path };
}

// Steps: validate -> check limits -> get CV text (new file or saved CV) -> AI -> compute score -> save.
// A new CV is saved only after the AI worked, so a failed try leaves no extra copy.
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
  const newFile = file instanceof File && file.size > 0 ? file : null;
  let cvId = "";
  let cvText: string;

  if (newFile) {
    if (!cvFileType(newFile)) return "Upload a PDF or DOCX file.";
    if (newFile.size > MAX_CV_BYTES) return `File is too large (max ${MAX_CV_MB} MB).`;

    try {
      cvText = await extractCvText(newFile);
    } catch {
      return "We could not read this file. Try another PDF or a DOCX.";
    }
    if (cvText.length < 100) {
      return "We couldn't read text from this CV. If it is a scanned image, upload a text PDF or DOCX.";
    }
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

  // 3. Save the new CV and the result, then open the result page.
  const newCv = newFile ? await saveCv(supabase, user.id, newFile, cvText) : null;
  if (newFile && !newCv) return "Could not save your CV. Please try again.";
  if (newCv) cvId = newCv.id;

  const { data: match, error } = await supabase
    .from("match_results")
    .insert({ ...input.data, cv_id: cvId, score: computed.score, result })
    .select("id")
    .single();
  if (error || !match) {
    if (newCv) {
      await supabase.storage.from("cvs").remove([newCv.path]);
      await supabase.from("cv_documents").delete().eq("id", newCv.id);
    }
    return "Could not save the result. Please try again.";
  }
  await recordSuccess(supabase, "cv_match");

  redirect(`/match/${match.id}`);
}
