// Simple readability checks for CV software (ATS). This is not an ATS score and never changes the match score.
import type { CvDetails } from "@/lib/schemas";

export type Observation = { ok: boolean; text: string };

export const ATS_LIMITS =
  "These are basic readability checks, not an ATS score. Every company uses different software and settings, and we cannot test your CV in them. A CV that passes all these checks can still be read wrongly or rejected. We also cannot reliably detect columns, tables or text inside images.";

const HEADINGS: [string, RegExp][] = [
  ["Education", /^\W*(education|academic|qualification)/im],
  ["Skills", /^\W*((technical|key|core|professional|soft) )?(skills|competenc)/im],
  ["Experience or Projects", /^\W*((work|professional|relevant|academic|personal) )?(experience|employment|internships?|projects?)/im],
];

export function checkReadability(cvText: string, fromScan: boolean, details: CvDetails): Observation[] {
  const words = cvText.split(/\s+/).length;
  const missing = HEADINGS.filter(([, pattern]) => !pattern.test(cvText)).map(([name]) => name);
  const undated = details.experience.filter((e) => !e.start || !e.end).length;
  const check = (ok: boolean, good: string, bad: string): Observation => ({ ok, text: ok ? good : bad });

  return [
    check(!fromScan, "The text can be selected and copied.", "Your CV is a picture. Many systems cannot read it. Export it as a text PDF or DOCX."),
    check(/[\w.+-]+@[\w-]+\.\w+/.test(cvText), "An email address was found.", "No email address was found."),
    check(/\+?\d[\d\s()-]{8,}\d/.test(cvText), "A phone number was found.", "No phone number was found."),
    check(missing.length === 0, "The main section headings were found.", `No clear heading was found for: ${missing.join(", ")}.`),
    check(undated === 0, "No experience entry is missing dates.", `Experience entries without a clear start and end month: ${undated}.`),
    check(
      words >= 120 && words <= 1000,
      `The length looks fine (${words} words).`,
      `The CV has ${words} words. One or two full pages usually work best for students.`,
    ),
  ];
}
