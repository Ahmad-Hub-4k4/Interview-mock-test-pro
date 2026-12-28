"use server";

import { redirect } from "next/navigation";
import { isAiConfigured } from "@/lib/ai/client";
import { readCvDetails, readScan } from "@/lib/ai/cv";
import { AI_MESSAGES, aiErrorMessage } from "@/lib/ai/errors";
import { requireUser, type AppSupabase } from "@/lib/auth";
import { checkCvText, CV_TYPES, CvFileError, readCvFile, type CvFileType } from "@/lib/cv-text";
import { DB_ERROR, isUuid } from "@/lib/db";
import { firstError, type FormState } from "@/lib/form-state";
import { beginAttempt } from "@/lib/limits";
import { mainName } from "@/lib/match-score";
import { CvDetailsSchema, type CvDetails } from "@/lib/schemas";

const NOTHING_FOUND = "We read the text, but found no education, skills, projects or experience in it. Please upload your CV.";
const isEmpty = (d: CvDetails) => !d.skills.length && !d.education.length && !d.experience.length && !d.projects.length;

type NewCv = { file: File; type: CvFileType; text: string; fromScan: boolean; details: CvDetails };

// Steps: check the file -> read its text -> AI lists the details -> save -> open the review page.
// Nothing is saved if any step fails.
export async function uploadCv(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  if (!isAiConfigured()) return { error: AI_MESSAGES.not_configured };

  const file = formData.get("cv_file");
  if (!(file instanceof File) || !file.name) return { error: "Choose your CV file first." };

  let cv: NewCv;
  try {
    const { type, text: fileText } = await readCvFile(file);
    const limitMessage = await checkLimit(supabase);
    if (limitMessage) return { error: limitMessage };

    const text = fileText ?? checkCvText(await readScan(file));
    cv = { file, type, text, fromScan: fileText === null, details: await readCvDetails(text) };
  } catch (error) {
    return { error: error instanceof CvFileError ? error.message : aiErrorMessage(error) };
  }
  if (isEmpty(cv.details)) return { error: NOTHING_FOUND };

  const id = await saveCv(supabase, user.id, cv);
  if (!id) return { error: "Could not save your CV. Please try again." };
  redirect(`/match/cv/${id}`);
}

async function checkLimit(supabase: AppSupabase): Promise<string | null> {
  try {
    return await beginAttempt(supabase, "start_attempt");
  } catch {
    return DB_ERROR;
  }
}

// Saves the file, then its row. Returns null if it fails, and leaves nothing behind.
async function saveCv(supabase: AppSupabase, userId: string, cv: NewCv): Promise<string | null> {
  const path = `${userId}/${crypto.randomUUID()}.${cv.type}`;
  const upload = await supabase.storage.from("cvs").upload(path, cv.file, { contentType: CV_TYPES[cv.type] });
  if (upload.error) return null;

  const { data, error } = await supabase
    .from("cv_documents")
    .insert({
      file_path: path,
      file_name: cv.file.name.slice(0, 200),
      extracted_text: cv.text,
      text_source: cv.fromScan ? "scan" : "text",
      parsed: cv.details,
    })
    .select("id")
    .single();
  if (error || !data) {
    await supabase.storage.from("cvs").remove([path]);
    return null;
  }
  return data.id;
}

// For CVs that were uploaded before the review step existed: read the details from the saved text.
export async function readSavedCv(cvId: string): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isAiConfigured()) return { error: AI_MESSAGES.not_configured };
  if (!isUuid(cvId)) return { error: "CV not found." };

  const { data: cv, error } = await supabase.from("cv_documents").select("extracted_text").eq("id", cvId).maybeSingle();
  if (error) return { error: DB_ERROR };
  if (!cv) return { error: "CV not found." };

  const limitMessage = await checkLimit(supabase);
  if (limitMessage) return { error: limitMessage };

  let details: CvDetails;
  try {
    details = await readCvDetails(cv.extracted_text);
  } catch (e) {
    return { error: aiErrorMessage(e) };
  }
  if (isEmpty(details)) return { error: NOTHING_FOUND };

  const saved = await supabase.from("cv_documents").update({ parsed: details }).eq("id", cvId).select("id").single();
  if (saved.error || !saved.data) return { error: "Could not save the details. Please try again." };
  redirect(`/match/cv/${cvId}`);
}

// Saves the details after the user checked them. Only then can the CV be matched with a job.
export async function saveReview(cvId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isUuid(cvId)) return { error: "CV not found." };

  let input: unknown;
  try {
    input = JSON.parse(String(formData.get("details")));
  } catch {
    return { error: "The form could not be read. Reload the page and try again." };
  }
  const parsed = CvDetailsSchema.omit({ removed_skills: true }).safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const details = parsed.data;

  const unnamed = [...details.education, ...details.experience, ...details.projects].some((entry) => !entry.title);
  if (unnamed) return { error: "Every education, experience and project entry needs a title." };
  const wrongDates = details.experience.find((e) => e.start && e.end && e.end !== "present" && e.end < e.start);
  if (wrongDates) return { error: `"${wrongDates.title}" ends before it starts. Please correct the dates.` };

  const { data: cv, error } = await supabase.from("cv_documents").select("parsed").eq("id", cvId).maybeSingle();
  if (error) return { error: DB_ERROR };
  const before = CvDetailsSchema.safeParse(cv?.parsed);
  if (!before.success) return { error: "CV not found." };

  // Remember skills that the user removed, so the old CV text cannot earn points for them.
  const kept = new Set(details.skills.map(mainName));
  const all = new Set([...before.data.removed_skills, ...before.data.skills]);
  const removed_skills = [...all].filter((skill) => !kept.has(mainName(skill)));

  const saved = await supabase
    .from("cv_documents")
    .update({ parsed: { ...details, removed_skills }, reviewed_at: new Date().toISOString() })
    .eq("id", cvId)
    .select("id")
    .single();
  if (saved.error || !saved.data) return { error: "Could not save your changes. Please try again." };
  redirect(`/match?cv=${cvId}`);
}
