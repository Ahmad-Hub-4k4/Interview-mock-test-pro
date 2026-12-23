"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { firstError, type FormState } from "@/lib/form-state";
import { ProfileSchema } from "@/lib/schemas";

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const parsed = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  // .select().single() makes "no row was changed" an error instead of a false "saved".
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id).select("id").single();
  if (error) return { error: "Could not save your profile. Please try again." };

  revalidatePath("/", "layout");
  return { success: "Profile saved." };
}

// Deletes the user's CV files and all their rows. RLS makes sure only their own rows are touched.
export async function deleteAllData(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  if (formData.get("confirm") !== "DELETE") return { error: 'Type DELETE (in capitals) to confirm.' };

  const { data: files } = await supabase.storage.from("cvs").list(user.id, { limit: 1000 });
  if (files?.length) {
    await supabase.storage.from("cvs").remove(files.map((f) => `${user.id}/${f.name}`));
  }

  // Order matters only for readability; foreign keys use "on delete set null / cascade".
  for (const table of ["applications", "interview_sessions", "match_results", "cv_documents"] as const) {
    const { error } = await supabase.from(table).delete().eq("user_id", user.id);
    if (error) return { error: `Could not delete ${table}. Please try again.` };
  }

  await supabase.from("profiles").update({ full_name: null, university: null, target_role: null }).eq("id", user.id);
  redirect("/dashboard");
}
