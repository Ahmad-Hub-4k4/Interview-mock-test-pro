import { z } from "zod";
import { APPLICATION_STATUSES, DIFFICULTIES, INTERVIEW_TYPES } from "@/lib/constants";

// ---------- AI outputs (Gemini must return exactly these shapes) ----------

// Gemini ignores maximum lengths, so we ask for a length and cut longer text instead of rejecting it.
const aiText = (max: number) =>
  z
    .string()
    .describe(`At most ${max} characters.`)
    .transform((v) => v.trim().slice(0, max));

const skillList = z.array(aiText(60)).max(40);

export const MatchAiSchema = z.object({
  cv_skills: skillList,
  required_skills: skillList,
  nice_to_have_skills: skillList,
  matched_skills: skillList,
  missing_skills: skillList,
  summary: aiText(800),
  cv_tips: z.array(aiText(300)).min(1).max(6),
});
export type MatchAi = z.infer<typeof MatchAiSchema>;

// What we store in match_results.result (AI output + our own computed lists).
export type MatchResult = MatchAi & { nice_missing: string[] };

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
