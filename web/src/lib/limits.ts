import type { AppSupabase } from "@/lib/auth";
import { BURST_LIMIT, PLAN_LIMITS, type AiKind, type LimitedKind, type Plan } from "@/lib/constants";

const LABELS: Record<LimitedKind, string> = { cv_match: "CV matches", interview_start: "mock interviews" };

// Pure rule (tested): returns an error message, or null if the user may continue.
export function limitError(plan: Plan, kind: AiKind, monthlyUsed: number, recentCalls: number): string | null {
  if (recentCalls >= BURST_LIMIT.calls) {
    return `Too many AI requests. Please wait ${BURST_LIMIT.minutes} minutes and try again.`;
  }
  if (kind === "interview_eval") return null; // answers are covered by the interview limit
  const limit = PLAN_LIMITS[plan][kind];
  if (monthlyUsed >= limit) {
    return `You have used all ${limit} ${LABELS[kind]} for this month on the ${plan} plan.`;
  }
  return null;
}

function startOfMonthIso() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

export async function getPlan(supabase: AppSupabase, userId: string): Promise<Plan> {
  const { data } = await supabase.from("profiles").select("plan").eq("id", userId).single();
  return (data?.plan as Plan) ?? "free";
}

export async function countUsage(supabase: AppSupabase, kind: AiKind | null, sinceIso: string) {
  let query = supabase.from("ai_usage").select("id", { count: "exact", head: true }).gte("created_at", sinceIso);
  if (kind) query = query.eq("kind", kind);
  const { count } = await query;
  return count ?? 0;
}

// Check limits before an AI call. RLS makes sure we only count this user's rows.
export async function checkAiLimit(supabase: AppSupabase, userId: string, kind: AiKind) {
  const tenMinutesAgo = new Date(Date.now() - BURST_LIMIT.minutes * 60_000).toISOString();
  const [plan, monthlyUsed, recentCalls] = await Promise.all([
    getPlan(supabase, userId),
    countUsage(supabase, kind, startOfMonthIso()),
    countUsage(supabase, null, tenMinutesAgo),
  ]);
  return limitError(plan, kind, monthlyUsed, recentCalls);
}

export async function recordAiUsage(supabase: AppSupabase, kind: AiKind) {
  await supabase.from("ai_usage").insert({ kind });
}

export async function monthlyUsage(supabase: AppSupabase) {
  const since = startOfMonthIso();
  const [cvMatch, interviews] = await Promise.all([
    countUsage(supabase, "cv_match", since),
    countUsage(supabase, "interview_start", since),
  ]);
  return { cv_match: cvMatch, interview_start: interviews };
}
