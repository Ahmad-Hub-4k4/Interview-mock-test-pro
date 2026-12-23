// Made-up AI answers for automated tests only. The app itself never imports this file.
import type { CompareAi, CvDetails, Evaluation, QuestionSet } from "@/lib/schemas";

// The details of CV_TEXT in cv-files.ts.
export function mockDetails(changes: Partial<CvDetails> = {}): CvDetails {
  return {
    skills: ["React", "TypeScript", "SQL", "Git"],
    education: [
      {
        title: "BS Computer Science",
        school: "Example University",
        level: "bachelor",
        in_progress: true,
        text: "BS Computer Science, Example University, 2022 - 2026",
      },
    ],
    experience: [
      {
        title: "Web Intern",
        company: "Example Soft",
        start: "2024-06",
        end: "2024-08",
        text: "Web Intern, Example Soft, Jun 2024 - Aug 2024\nFixed bugs in a React dashboard.",
      },
    ],
    projects: [
      { title: "Budget App", text: "Budget App\nBuilt a budget tracker for students with React and stored the data in SQL." },
    ],
    removed_skills: [],
    ...changes,
  };
}

type Requirement = CompareAi["requirements"][number];

export function mockRequirement(name: string, changes: Partial<Requirement> = {}): Requirement {
  return { name, kind: "required", job_quote: name, status: "met", quote: name, project_quote: "", reason: "Test reason.", ...changes };
}

export function mockCompare(requirements: Requirement[], changes: Partial<CompareAi> = {}): CompareAi {
  return {
    requirements,
    experience: { asked: false, months_required: 0, job_quote: "", relevant_entries: [] },
    education: { asked: false, level: null, students_accepted: false, job_quote: "", fitting_entries: [] },
    summary: "Test summary.",
    cv_tips: ["Test tip."],
    ...changes,
  };
}

export function mockQuestions(role: string, count: number, focusSkills: string[]): QuestionSet {
  return {
    questions: Array.from({ length: count }, (_, i) => {
      const skill = focusSkills[i % (focusSkills.length || 1)] ?? role;
      return {
        question: `(Test) Question ${i + 1}: Tell me about a time you used ${skill} as a ${role}.`,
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
    improvements: ["Test improvement."],
    better_answer: "A strong answer explains the situation, your action and the measurable result.",
    summary: "Test score based on answer length only.",
  };
}
