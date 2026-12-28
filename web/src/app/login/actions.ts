"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authErrorMessage } from "@/lib/auth-errors";
import { isSupabaseConfigured } from "@/lib/env";
import { firstError, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";

const CredentialsSchema = z.object({
  email: z.email("Enter a valid email."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(72),
});

async function siteUrl() {
  const h = await headers();
  // "||" not "??": .env.local ships with this set to an empty string.
  return process.env.NEXT_PUBLIC_SITE_URL || `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

// One action for both forms: hidden field "mode" is "login" or "signup".
export async function emailAuth(prev: FormState, formData: FormData): Promise<FormState> {
  return formData.get("mode") === "signup" ? signUp(prev, formData) : signIn(prev, formData);
}

async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return { error: "Supabase is not configured yet. See web/README.md." };
  const parsed = CredentialsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: authErrorMessage(error) };

  redirect("/dashboard");
}

async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return { error: "Supabase is not configured yet. See web/README.md." };
  const parsed = CredentialsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${await siteUrl()}/auth/callback` },
  });
  if (error) return { error: authErrorMessage(error) };

  // Email confirmation is on, so there is no session yet. Supabase answers the same way
  // when the email already has an account, so the message covers both cases.
  if (!data.session) {
    return { success: "Check your email for a confirmation link. If you already have an account, just log in." };
  }
  redirect("/profile");
}

export async function signInWithGoogle() {
  if (!isSupabaseConfigured) return;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteUrl()}/auth/callback` },
  });
  if (error || !data.url) redirect("/login?error=google");
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
