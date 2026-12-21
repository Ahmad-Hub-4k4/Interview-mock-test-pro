// Values reused from the original Streamlit app (app.py), plus CareerPulse settings.
export const ROLES = ["Python Developer", "Web Developer", "Data Analyst", "AI Engineer", "Software Engineer"];
export const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"] as const;
export const INTERVIEW_TYPES = ["Technical", "HR", "Mixed"] as const;

export const QUESTIONS_PER_INTERVIEW = 5;

export const APPLICATION_STATUSES = ["saved", "applied", "interview", "offer", "rejected"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export type Plan = "free" | "pro";
export type LimitedKind = "cv_match" | "interview_start";
export type AiKind = LimitedKind | "interview_eval";

// Monthly limits per plan (see docs/CAREERPULSE_PRD.md §7). Infinity = no limit.
export const PLAN_LIMITS: Record<Plan, { cv_match: number; interview_start: number; applications: number }> = {
  free: { cv_match: 3, interview_start: 2, applications: 20 },
  pro: { cv_match: 30, interview_start: 20, applications: Infinity },
};

// Burst limit for every user: max AI calls in a short window.
export const BURST_LIMIT = { calls: 10, minutes: 10 };

export const MAX_CV_BYTES = 5 * 1024 * 1024;
