import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

// Use at the top of every private page and Server Action.
// Returns a Supabase client (acting as this user) and the user. Redirects to /login if logged out.
export async function requireUser() {
  await connection(); // always render per request (private data), never at build time
  if (!isSupabaseConfigured) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  return { supabase, user: data.user };
}

export type AppSupabase = Awaited<ReturnType<typeof createClient>>;
