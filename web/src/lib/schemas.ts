import { z } from "zod";
import { APPLICATION_STATUSES, DIFFICULTIES, INTERVIEW_TYPES } from "@/lib/constants";
import type { ScoreResult } from "@/lib/match-score";

// ---------- AI outputs (Gemini must return exactly these shapes) ----------

// Gemini ignores maximum lengths, so we ask for a length and cut longer text instead of rejecting it.
const aiText = (max: number) =>
  z
    .string()
    .describe(`At most ${max} characters.`)
    .transform((v) => v.trim().slice(0, max));

const skillList = z.array(aiText(60)).max(60);

// ---------- CV details: read by the AI, corrected by the user ----------

export const EDUCATION_LEVELS = ["school", "intermediate", "diploma", "bachelor", "master", "phd"] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

// "2024-06", or empty when unknown. Anything else becomes empty, so the user can fill it in.
const cleanMonth = (v: string) => (/^(19|20)\d\d-(0[1-9]|1[0-2])$/.test(v.trim()) ? v.trim() : "");
const startMonth = z.string().describe('"YYYY-MM", or "" if the month is not written.').transform(cleanMonth);
const endMonth = z
  .string()
  .describe('"YYYY-MM", "present", or "" if the month is not written.')
  .transform((v) => (v.trim().toLowerCase() === "present" ? "present" : cleanMonth(v)));

const name = aiText(150);
const cvLines = aiText(2000);

export const CvDetailsAiSchema = z.object({
  skills: skillList,
  education: z
    .array(z.object({ title: name, school: name, level: z.enum(EDUCATION_LEVELS), in_progress: z.boolean(), text: cvLines }))
    .max(10),
  experience: z.array(z.object({ title: name, company: name, start: startMonth, end: endMonth, text: cvLines })).max(15),
  projects: z.array(z.object({ title: name, text: cvLines })).max(15),
});

// What we store in cv_documents.parsed.
export const CvDetailsSchema = CvDetailsAiSchema.extend({ removed_skills: z.array(aiText(60)).max(200) });
export type CvDetails = z.infer<typeof CvDetailsSchema>;

export const ScanSchema = z.object({ text: z.string() });

// ---------- CV compared with a job. The AI suggests, lib/match-score.ts decides ----------

export const CompareAiSchema = z.object({
  requirements: z
    .array(
      z.object({
        name: aiText(60),
        kind: z.enum(["required", "preferred"]),
        job_quote: aiText(400),
        status: z.enum(["met", "partly", "not_found"]),
        quote: aiText(400),
        project_quote: aiText(400),
        reason: aiText(200),
      }),
    )
    .max(40),
  experience: z.object({
    asked: z.boolean(),
    months_required: z.number().int().min(0).max(600),
    job_quote: aiText(400),
    relevant_entries: z.array(z.number().int()).max(15),
  }),
  education: z.object({
    asked: z.boolean(),
    level: z.enum(EDUCATION_LEVELS).nullable(),
    students_accepted: z.boolean(),
    job_quote: aiText(400),
    fitting_entries: z.array(z.number().int()).max(10),
  }),
  summary: aiText(800),
  cv_tips: z
    .array(aiText(300))
    .min(1)
    .transform((tips) => tips.slice(0, 5)),
});
export type CompareAi = z.infer<typeof CompareAiSchema>;

// What we store in match_results.result. Results from before phase 3 have no `details`.
export type MatchResult = {
  summary: string;
  cv_tips: string[];
  matched_skills: string[];
  missing_skills: string[];
  nice_missing?: string[];
  details?: ScoreResult & { from_scan: boolean };
};

export const QuestionSetSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string().min(10).transform((v) => v.slice(0, 600)),
        skills_tested: z.array(aiText(60)).max(5),
        hint: aiText(300),
      }),
    )
    .min(1)
    .max(10),
});
export type QuestionSet = z.infer<typeof QuestionSetSchema>;

// Gemini sometimes writes "None" when it has no point to make. Leave those out.
const pointList = z
  .array(aiText(300))
  .max(4)
  .transform((points) => points.filter((point) => !/^(none|n\/a|nil)?\.?$/i.test(point)));

const rubricScore = z.number().int().min(1).max(5);

export const EvaluationSchema = z.object({
  scores: z.object({
    relevance: rubricScore,
    accuracy: rubricScore,
    structure: rubricScore,
    depth: rubricScore,
    communication: rubricScore,
  }),
  strengths: pointList,
  improvements: pointList,
  better_answer: aiText(2000),
  summary: aiText(500),
});
export type Evaluation = z.infer<typeof EvaluationSchema>;

// ---------- Form inputs (validated on the server) ----------

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

export const MatchInputSchema = z.object({
  job_title: optionalText(120),
  company: optionalText(120),
  job_description: z
    .string()
    .trim()
    .min(100, "Paste the full job description (at least 100 characters).")
    .max(15000, "Job description is too long (max 15,000 characters)."),
});

export const InterviewStartSchema = z.object({
  role: z.string().trim().min(2, "Enter a job role.").max(80),
  difficulty: z.enum(DIFFICULTIES),
  interview_type: z.enum(INTERVIEW_TYPES),
  match_id: z.uuid().nullable(),
});

export const AnswerSchema = z.object({
  question_id: z.uuid(),
  answer: z
    .string()
    .trim()
    .min(20, "Write a little more (at least 20 characters).")
    .max(5000, "Answer is too long (max 5,000 characters)."),
});

export const ApplicationSchema = z.object({
  company: z.string().trim().min(1, "Company is required.").max(120),
  role: z.string().trim().min(1, "Role is required.").max(120),
  job_link: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https?:\/\//i.test(v), "Link must start with http:// or https://")
    .transform((v) => v || null),
  status: z.enum(APPLICATION_STATUSES),
  deadline: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Invalid date.")
    .transform((v) => v || null),
  notes: optionalText(2000),
  match_id: z.uuid().nullable(),
});

export const ProfileSchema = z.object({
  full_name: optionalText(100),
  university: optionalText(120),
  target_role: optionalText(80),
  feedback_language: z.enum(["en", "roman_urdu"]),
});
