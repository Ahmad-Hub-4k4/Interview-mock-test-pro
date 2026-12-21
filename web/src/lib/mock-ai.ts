// Fake AI answers used only when GEMINI_API_KEY is not set,
// so the whole app can be clicked through locally without an API key.
import type { Evaluation, MatchAi, QuestionSet } from "@/lib/schemas";

const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "React", "Next.js", "Node", "Python", "Django", "SQL", "Postgres",
  "Git", "HTML", "CSS", "Tailwind", "Java", "C++", "Excel", "Power BI", "Machine Learning",
  "Communication", "Teamwork", "REST API", "Docker", "Linux", "AWS",
];

function findSkills(text: string) {
  const lower = text.toLowerCase();
  return KNOWN_SKILLS.filter((s) => lower.includes(s.toLowerCase()));
}

export function mockMatch(cvText: string, jobDescription: string): MatchAi {
  const cv = findSkills(cvText);
  const job = findSkills(jobDescription);
  const required = job.length ? job : ["Communication"];
  return {
    cv_skills: cv,
    required_skills: required,
    nice_to_have_skills: [],
    matched_skills: required.filter((s) => cv.includes(s)),
    missing_skills: required.filter((s) => !cv.includes(s)),
    summary: "Demo mode: this result uses simple keyword matching because no Gemini API key is set.",
    cv_tips: ["Add a GEMINI_API_KEY to get real AI feedback.", "List your projects with the tools you used."],
  };
}

export function mockQuestions(role: string, count: number, focusSkills: string[]): QuestionSet {
  return {
    questions: Array.from({ length: count }, (_, i) => {
      const skill = focusSkills[i % (focusSkills.length || 1)] ?? role;
      return {
        question: `(Demo) Question ${i + 1}: Tell me about a time you used ${skill} as a ${role}.`,
        skills_tested: [skill],
        hint: "Use a real example: situation, what you did, and the result.",
      };
    }),
  };
}

export function mockEvaluation(answer: string): Evaluation {
  const points = Math.min(5, Math.max(1, Math.round(answer.length / 120)));
  return {
    scores: { relevance: points, accuracy: points, structure: points, depth: points, communication: points },
    strengths: ["You answered the question."],
    improvements: ["Demo mode: add a GEMINI_API_KEY for a real evaluation."],
    better_answer: "A strong answer explains the situation, your action and the measurable result.",
    summary: "Demo score based on answer length only.",
  };
}
