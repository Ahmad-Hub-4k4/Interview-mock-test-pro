"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser, type AppSupabase } from "@/lib/auth";
import { APPLICATION_STATUSES, PLAN_LIMITS } from "@/lib/constants";
import { firstError, type FormState } from "@/lib/form-state";
import { getPlan } from "@/lib/limits";
import { ApplicationSchema } from "@/lib/schemas";

async function applicationLimitError(supabase: AppSupabase, userId: string) {
  const [plan, { count }] = await Promise.all([
    getPlan(supabase, userId),
    supabase.from("applications").select("id", { count: "exact", head: true }),
  ]);
  const limit = PLAN_LIMITS[plan].applications;
  return (count ?? 0) >= limit ? `The ${plan} plan can track up to ${limit} applications.` : null;
}

export async function addApplication(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const parsed = ApplicationSchema.safeParse({
    ...Object.fromEntries(formData),
    match_id: formData.get("match_id") || null,
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const limitMessage = await applicationLimitError(supabase, user.id);
  if (limitMessage) return { error: limitMessage };

  const { error } = await supabase.from("applications").insert(parsed.data);
  if (error) return { error: "Could not save. Please try again." };

  revalidatePath("/tracker");
  return { success: "Application added." };
}

export async function updateApplicationStatus(id: string, formData: FormData) {
  const { supabase } = await requireUser();
  const status = String(formData.get("status"));
  if (!APPLICATION_STATUSES.includes(status as (typeof APPLICATION_STATUSES)[number])) return;

  await supabase.from("applications").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/tracker");
}

export async function deleteApplication(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("applications").delete().eq("id", id);
  revalidatePath("/tracker");
}

// "Save to tracker" button on a match result page.
export async function saveMatchToTracker(matchId: string) {
  const { supabase, user } = await requireUser();
  const { data: match } = await supabase.from("match_results").select("id, job_title, company").eq("id", matchId).single();
  if (!match) redirect("/tracker");

  const { data: existing } = await supabase.from("applications").select("id").eq("match_id", matchId).maybeSingle();
  if (!existing && !(await applicationLimitError(supabase, user.id))) {
    await supabase.from("applications").insert({
      match_id: match.id,
      company: match.company || "Unknown company",
      role: match.job_title || "Untitled role",
      status: "saved",
    });
  }
  redirect("/tracker");
}
