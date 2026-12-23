import type { AppSupabase } from "@/lib/auth";
import { BURST_LIMITS, BURST_MINUTES, PLAN_LIMITS, type AttemptKind, type LimitedKind, type Plan } from "@/lib/constants";
import { throwIfError, unwrap } from "@/lib/db";

const LABELS: Record<LimitedKind, string> = { cv_match: "CV matches", interview_start: "mock interviews" };

// Pure rules (tested): return an error message, or null if the user may continue.
export function monthlyLimitError(plan: Plan, kind: LimitedKind, used: number): string | null {
  const limit = PLAN_LIMITS[plan][kind];
  return used >= limit ? `You have used all ${limit} ${LABELS[kind]} for this month on the ${plan} plan.` : null;
}

export function burstLimitError(kind: AttemptKind, recent: number): string | null {
  return recent >= BURST_LIMITS[kind]
    ? `Too many AI requests. Please wait ${BURST_MINUTES} minutes and try again.`
    : null;
}

function startOfMonthIso() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

export async function getPlan(supabase: AppSupabase, userId: string): Promise<Plan> {
  const profile = unwrap(await supabase.from("profiles").select("plan").eq("id", userId).maybeSingle());
  return (profile?.plan as Plan) ?? "free";
}

// RLS makes sure we only count this user's rows.
async function countUsage(supabase: AppSupabase, kind: LimitedKind | AttemptKind, sinceIso: string) {
  const { count, error } = await supabase
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("kind", kind)
    .gte("created_at", sinceIso);
  throwIfError(error);
  return count ?? 0;
}

// Call before starting a CV match or an interview. Returns an error message, or null after noting the attempt.
export async function beginStart(supabase: AppSupabase, userId: string, kind: LimitedKind) {
  const [plan, used] = await Promise.all([getPlan(supabase, userId), countUsage(supabase, kind, startOfMonthIso())]);
  return monthlyLimitError(plan, kind, used) ?? (await beginAttempt(supabase, "start_attempt"));
}

// Call before evaluating an answer. Attempts count even if the AI fails, to stop rapid repeats.
export async function beginAttempt(supabase: AppSupabase, kind: AttemptKind) {
  const since = new Date(Date.now() - BURST_MINUTES * 60_000).toISOString();
  const message = burstLimitError(kind, await countUsage(supabase, kind, since));
  if (message) return message;
  throwIfError((await supabase.from("ai_usage").insert({ kind })).error);
  return null;
}

// Call only after the result is saved, so a failed AI call does not use up the monthly limit.
export async function recordSuccess(supabase: AppSupabase, kind: LimitedKind) {
  const { error } = await supabase.from("ai_usage").insert({ kind });
  if (error) console.error("Usage was not recorded:", error.code); // the user already has the result
}

export async function monthlyUsage(supabase: AppSupabase) {
  const since = startOfMonthIso();
  const [cvMatch, interviews] = await Promise.all([
    countUsage(supabase, "cv_match", since),
    countUsage(supabase, "interview_start", since),
  ]);
  return { cv_match: cvMatch, interview_start: interviews };
}
