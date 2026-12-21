"use server";

import { redirect } from "next/navigation";
import { generateJson } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { MAX_CV_BYTES } from "@/lib/constants";
import { cvFileType, extractCvText } from "@/lib/cv-text";
import { firstError, type FormState } from "@/lib/form-state";
import { checkAiLimit, recordAiUsage } from "@/lib/limits";
import { mockMatch } from "@/lib/mock-ai";
import { matchPrompt } from "@/lib/prompts";
import { MatchAiSchema, MatchInputSchema, type MatchResult } from "@/lib/schemas";
import { computeMatch } from "@/lib/scoring";

// Steps: validate -> check limits -> get CV text (new upload or saved CV) -> AI -> compute score -> save.
export async function analyzeMatch(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();

  const input = MatchInputSchema.safeParse({
    job_title: formData.get("job_title") ?? "",
    company: formData.get("company") ?? "",
    job_description: formData.get("job_description") ?? "",
  });
  if (!input.success) return { error: firstError(input.error) };

  const limitMessage = await checkAiLimit(supabase, user.id, "cv_match");
  if (limitMessage) return { error: limitMessage };

  // 1. CV text: from a new file, or from a CV saved earlier.
  const file = formData.get("cv_file");
  const savedCvId = String(formData.get("saved_cv_id") ?? "");
  let cvId: string;
  let cvText: string;

  if (file instanceof File && file.size > 0) {
    const type = cvFileType(file);
    if (!type) return { error: "Upload a PDF or DOCX file." };
    if (file.size > MAX_CV_BYTES) return { error: "File is too large (max 5 MB)." };

    try {
      cvText = await extractCvText(file);
    } catch {
      return { error: "We could not read this file. Try another PDF or a DOCX." };
    }
    if (cvText.length < 100) {
      return { error: "We couldn't read text from this CV. If it is a scanned image, upload a text PDF or DOCX." };
    }

    const path = `${user.id}/${crypto.randomUUID()}.${type}`;
    const upload = await supabase.storage.from("cvs").upload(path, file, { contentType: file.type });
    if (upload.error) return { error: "Could not save your CV. Please try again." };

    const { data: cv, error } = await supabase
      .from("cv_documents")
      .insert({ file_path: path, file_name: file.name.slice(0, 200), extracted_text: cvText })
      .select("id")
      .single();
    if (error || !cv) return { error: "Could not save your CV. Please try again." };
    cvId = cv.id;
  } else if (savedCvId) {
    const { data: cv } = await supabase.from("cv_documents").select("id, extracted_text").eq("id", savedCvId).single();
    if (!cv) return { error: "Saved CV not found. Please upload it again." };
    cvId = cv.id;
    cvText = cv.extracted_text;
  } else {
    return { error: "Upload your CV or choose a saved one." };
  }

  // 2. AI analysis + our own score.
  let ai;
  try {
    await recordAiUsage(supabase, "cv_match");
    ai = await generateJson(matchPrompt(cvText, input.data.job_description), MatchAiSchema, () =>
      mockMatch(cvText, input.data.job_description),
    );
  } catch (e) {
    return { error: e instanceof Error ? e.message : "AI analysis failed." };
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
  if (error || !match) return { error: "Could not save the result. Please try again." };

  redirect(`/match/${match.id}`);
}
