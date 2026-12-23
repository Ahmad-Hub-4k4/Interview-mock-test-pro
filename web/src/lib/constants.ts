// Values reused from the original Streamlit app (app.py), plus CareerPulse settings.
export const ROLES = ["Python Developer", "Web Developer", "Data Analyst", "AI Engineer", "Software Engineer"];
export const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"] as const;
export const INTERVIEW_TYPES = ["Technical", "HR", "Mixed"] as const;

export const QUESTIONS_PER_INTERVIEW = 5;

export const APPLICATION_STATUSES = ["saved", "applied", "interview", "offer", "rejected"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export type Plan = "free" | "pro";
export type LimitedKind = "cv_match" | "interview_start";
export type AttemptKind = "start_attempt" | "answer_attempt";

// Monthly limits per plan (see docs/CAREERPULSE_PRD.md §7). Infinity = no limit.
export const PLAN_LIMITS: Record<Plan, { cv_match: number; interview_start: number; applications: number }> = {
  free: { cv_match: 3, interview_start: 2, applications: 20 },
  pro: { cv_match: 30, interview_start: 20, applications: Infinity },
};

// Burst limits for every user: max tries in a short window, counted separately.
// One interview needs 1 start and 5 answers, so 20 answers leave room for retries.
export const BURST_MINUTES = 10;
export const BURST_LIMITS: Record<AttemptKind, number> = { start_attempt: 10, answer_attempt: 20 };

// Vercel refuses requests above 4.5 MB, so the CV limit is 4 MB.
export const MAX_CV_MB = 4;
export const MAX_CV_BYTES = MAX_CV_MB * 1024 * 1024;
export const MAX_CV_PAGES = 10;
export const MAX_CV_CHARS = 20_000;
export const MAX_UNZIPPED_BYTES = 20 * 1024 * 1024; // a small DOCX can unpack to a huge file
