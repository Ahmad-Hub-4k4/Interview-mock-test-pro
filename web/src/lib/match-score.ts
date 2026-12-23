// Checks the AI's evidence and calculates the CV Match score. No AI and no database here, so it is easy to test.
// The AI only suggests quotes and statuses. Every point is decided by this file.
import type { CompareAi, CvDetails, EducationLevel } from "@/lib/schemas";

export const WEIGHTS = { required: 50, experience: 15, projects: 15, education: 10, preferred: 10 };
export type PartKey = keyof typeof WEIGHTS;
const PROJECT_SKILLS_FOR_FULL_POINTS = 3;
const MAX_QUOTE = 300; // a longer "quote" could be the whole CV, which proves nothing

export type Status = "met" | "partly" | "not_found";
export const STATUS_VALUE: Record<Status, number> = { met: 1, partly: 0.5, not_found: 0 };

export type CheckedRequirement = {
  name: string;
  kind: "required" | "preferred";
  status: Status;
  quote: string | null; // copied from the CV, not from the AI
  note: string;
  project: { value: number; quote: string } | null; // a CV line that shows real use in a project
};
export type ScorePart = { key: PartKey; label: string; weight: number; value: number; points: number; note: string };
export type ScoreResult = {
  score: number; // 0-100, after scaling
  raw: number; // points earned
  applicable: number; // points that this job allows
  parts: ScorePart[];
  excluded: { label: string; weight: number; reason: string }[];
  requirements: CheckedRequirement[];
};

const LABELS: Record<PartKey, string> = {
  required: "Required skills",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  preferred: "Preferred skills",
};

// ---------- 1. Finding text ----------

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Each mark is replaced by one mark, so positions stay the same.
const plainMarks = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[‐-―]/g, "-");

// Find `quote` in `text`, ignoring case and spacing. Returns the exact words of the text, or null.
export function findQuote(text: string, quote: string): { text: string; start: number } | null {
  const words = plainMarks(quote).trim().replace(/^(["'…]|\.{2,})+|["'…]+$/g, "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const pattern = `(?<![\\p{L}\\p{N}])${words.map(escapeRegex).join("\\s+")}(?![\\p{L}\\p{N}])`;
  const match = new RegExp(pattern, "iu").exec(plainMarks(text));
  return match && { text: text.slice(match.index, match.index + match[0].length), start: match.index };
}

// Where a sentence or bullet ends. A line that continues in small letters is the same sentence, wrapped by the PDF.
const BREAK = /\n(?!\s*\p{Ll})|[•;]|[.!?](?=\s|$)/gu;

// The complete sentence, bullet or line around a piece of text.
function lineAround(text: string, found: { text: string; start: number }): string {
  const breaks = [...text.matchAll(BREAK)].map((m) => m.index);
  const start = breaks.filter((b) => b < found.start).at(-1) ?? -1;
  const end = breaks.find((b) => b >= found.start + found.text.length) ?? text.length;
  return text.slice(start + 1, end).replace(/\s+/g, " ").trim();
}

// Only the lines of an entry that really exist in the CV.
export function provenLines(entryText: string, cvText: string): string {
  return entryText
    .split("\n")
    .filter((line) => line.trim() && findQuote(cvText, line))
    .join("\n");
}

// ---------- 2. Skill names ----------

// Different names for the same skill. The first name is the main one.
const SAME_SKILL = [
  ["javascript", "js"], ["typescript", "ts"], ["react", "react.js", "reactjs"], ["next.js", "nextjs"],
  ["node.js", "nodejs", "node"], ["postgresql", "postgres"], ["html", "html5"], ["css", "css3"],
  ["tailwind css", "tailwind"], ["c#", "csharp"], ["rest api", "restful api"], ["unit testing", "unit test"],
  ["machine learning", "ml"], ["natural language processing", "nlp"], ["object oriented programming", "oop"],
  ["aws", "amazon web services"], ["google cloud", "gcp"], ["excel", "ms excel", "microsoft excel"],
  ["power bi", "powerbi"], ["microsoft office", "ms office"],
];

function sameSkills(skill: string): string[] {
  const name = skill.toLowerCase().replace(/[-\s]+/g, " ").trim();
  return SAME_SKILL.find((group) => group.some((n) => n === name || `${n}s` === name)) ?? [name];
}
export const mainName = (skill: string) => sameSkills(skill)[0];

// Does the text name this skill? "Java" is not found in "JavaScript", and "js" is not found in "Next.js".
export function namesSkill(text: string, skill: string): boolean {
  const names = [skill, ...skill.split(/\s+or\s+/i)].flatMap(sameSkills).filter(Boolean);
  return names.some((name) => {
    const words = name.split(" ").map(escapeRegex).join("[\\s-]+");
    return new RegExp(`(?<![\\p{L}\\p{N}.+#])${words}s?(?![\\p{L}\\p{N}+#])`, "iu").test(text);
  });
}

// Forms of the same action word. Only real forms of one word, never another word with a similar meaning.
const WORD_FORMS = [
  "install installs installed installing installation installations",
  "calculate calculates calculated calculating calculation calculations",
  "design designs designed designing",
  "develop develops developed developing development",
  "manage manages managed managing management",
  "test tests tested testing",
  "maintain maintains maintained maintaining maintenance",
  "repair repairs repaired repairing",
  "inspect inspects inspected inspecting inspection inspections",
  "analyse analyze analyses analyzes analysed analyzed analysing analyzing analysis",
  "prepare prepares prepared preparing preparation",
  "plan plans planned planning",
  "configure configures configured configuring configuration",
  "integrate integrates integrated integrating integration",
  "deploy deploys deployed deploying deployment",
  "automate automates automated automating automation",
  "edit edits edited editing",
  "write writes wrote written writing",
  "translate translates translated translating translation",
].map((forms) => forms.split(" "));

// "Helped install rooftop solar panels at 15 houses" shows "Solar panel installation".
// Only for names like "<thing> <action>". One-word skills must match exactly, so "React" is never found in "reacted".
export function namesOtherForm(text: string, skill: string): boolean {
  const words = skill.toLowerCase().split(/[\s-]+/).filter(Boolean);
  const forms = WORD_FORMS.find((list) => list.includes(words.at(-1) ?? ""));
  if (words.length < 2 || !forms) return false;

  const thing = `${words.slice(0, -1).map(escapeRegex).join("[\\s-]+").replace(/s$/, "")}s?`;
  const action = `(?:${forms.join("|")})`;
  // The thing must end there: "managed a project team" does not show "project management".
  const end = "(?=\\s*(?:$|[.,;:!?()]|(?:and|or|at|in|on|for|of|to|from|with|by|using|during|across)\\s))";
  const actionFirst = `${action}(?:\\s+[\\p{L}\\p{N}-]+){0,2}\\s+${thing}${end}`; // at most 2 words between
  const thingFirst = `${thing}\\s+(?:(?:was|were|is|are)\\s+)?${action}(?![\\p{L}\\p{N}])`;
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${actionFirst}|${thingFirst})`, "iu").test(text);
}
const NEGATIVE = /\b(not|never|without|didn't|couldn't|cannot|can't)\b/i;
const showsSkill = (text: string, skill: string, line = text) => namesSkill(text, skill) || (namesOtherForm(text, skill) && !NEGATIVE.test(line));

// "I plan to learn Docker" names Docker, but does not show it.
const NOT_USED =
  /\b(plan(s|ning)? to|wants? to|would like to|hop(e|ing) to|will learn|(currently|started|am) learning|not used|never used|no experience|have not|haven't|not worked|no knowledge)\b/i;

// ---------- 3. Real use in a project ----------

const ACTION =
  /\b(build|built|develop|creat|implement|design|integrat|deploy|wrote|writ(e|ing|ten)|train|analy[sz]|clean|automat|optimi[sz]|configur|test(ed|ing)|migrat|fetch|stor(ed|ing)|quer(ied|ying)|visuali[sz]|modell?(ed|ing)|connect|manag|prepar|us(ed|ing)|set up|install|calculat|edit(ed|ing)|improv|reduc|add(ed|ing)|made|monitor|schedul|track(ed|ing)|dr[ae]w|styl(ed|ing)|launch|releas|publish|host(ed|ing)|collect|process(ed|ing)|solv|organi[sz]|conduct|perform(ed|ing)|record(ed|ing))/i;
const LIST_LINE = /^\W*(tech|stack|tools?|skills?|languages?|frameworks?|libraries|keywords?|built with|made with)[^:]{0,25}:/i;
const SMALL_WORDS = /^(and|with|the|in|an|for|of|to|using|used|js)$/i;

// A list of skill names is not use. The line needs an action and at least 3 other words that say what was done.
export function showsUse(line: string, skillNames: string[]): boolean {
  if (LIST_LINE.test(line) || NOT_USED.test(line) || !ACTION.test(line)) return false;
  let rest = line;
  for (const name of skillNames.flatMap(sameSkills).filter(Boolean)) {
    rest = rest.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegex(name)}(?![\\p{L}\\p{N}+#])`, "giu"), " ");
  }
  const words = rest.match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  return words.filter((w) => !SMALL_WORDS.test(w)).length >= 3;
}

type AiRequirement = CompareAi["requirements"][number];

// A related skill (status "partly") can earn half. A skill that the CV names must also be named in the project line.
function findProjectUse(req: AiRequirement, status: Status, cvText: string, details: CvDetails): CheckedRequirement["project"] {
  if (!req.project_quote || req.project_quote.length > MAX_QUOTE) return null;
  for (const project of details.projects) {
    const text = provenLines(project.text, cvText);
    const found = findQuote(text, req.project_quote);
    if (!found) continue;
    const line = lineAround(text, found);
    if (!showsUse(line, [req.name, ...details.skills])) continue;
    if (showsSkill(line, req.name)) return { value: 1, quote: line };
    if (status === "partly") return { value: 0.5, quote: line };
  }
  return null;
}

// Each skill counts once, no matter how many projects or lines repeat it.
function projectPart(required: CheckedRequirement[]) {
  const shown = required.filter((r) => r.project);
  const needed = Math.min(PROJECT_SKILLS_FOR_FULL_POINTS, required.length);
  const note = shown.length
    ? `Required skills that your project lines show in use: ${shown.length}. Full points need ${needed}.`
    : "No project line shows how you used a required skill. A list of skill names does not count.";
  return { value: Math.min(1, shown.reduce((sum, r) => sum + r.project!.value, 0) / needed), note };
}

// ---------- 4. One requirement ----------

export function checkRequirement(req: AiRequirement, cvText: string, details: CvDetails): CheckedRequirement {
  const base = { name: req.name, kind: req.kind };
  const notFound = (note: string): CheckedRequirement => ({ ...base, status: "not_found", quote: null, note, project: null });

  if (details.removed_skills.some((s) => mainName(s) === mainName(req.name))) {
    return notFound("You removed this skill when you reviewed your CV.");
  }
  if (req.status === "not_found" || !req.quote) return notFound("We found no line in your CV that shows this.");

  const found = req.quote.length <= MAX_QUOTE ? findQuote(cvText, req.quote) : null;
  if (!found) return notFound("The suggested evidence is not in your CV, so it earns no points.");
  const line = lineAround(cvText, found);
  if (NOT_USED.test(line)) return notFound("Your CV says that you have not used this yet.");

  // A skill can be claimed in one place and denied in another.
  const denied = cvText.split(BREAK).some((line) => NOT_USED.test(line.replace(/\s+/g, " ")) && (namesSkill(line, req.name) || namesOtherForm(line, req.name)));
  if (denied) {
    const note = "Another line in your CV says that you have not used this yet.";
    return { ...base, status: "partly", quote: found.text, note, project: null };
  }

  const named = showsSkill(found.text, req.name, line);
  const status = named && req.status === "met" ? "met" : "partly";
  let note = req.reason;
  if (!named) note = "Your CV shows something related, but this line does not name the skill.";
  else if (status === "met") note = namesSkill(found.text, req.name) ? "Named in your CV." : "Your CV shows this in another form of the same words.";
  return { ...base, status, quote: found.text, note, project: findProjectUse(req, status, cvText, details) };
}

// Clean what the AI read from the CV: keep only skills and lines that are really there.
export function keepProven(details: CvDetails, cvText: string): CvDetails {
  const proven = <T extends { text: string }>(entries: T[]) => entries.map((e) => ({ ...e, text: provenLines(e.text, cvText) }));
  return {
    ...details,
    skills: details.skills.filter((s) => namesSkill(cvText, s)),
    education: proven(details.education),
    experience: proven(details.experience),
    projects: proven(details.projects),
  };
}

// ---------- 5. Experience and education ----------

function monthNumber(value: string, now: number): number | null {
  if (value === "present") return now;
  const [year, month] = value.split("-").map(Number);
  return year && month ? year * 12 + month - 1 : null;
}

// Different months worked. Two jobs in the same month count once.
export function monthsWorked(entries: { start: string; end: string }[], today: Date): number {
  const now = today.getUTCFullYear() * 12 + today.getUTCMonth();
  const months = new Set<number>();
  for (const entry of entries) {
    const start = monthNumber(entry.start, now);
    const end = monthNumber(entry.end, now);
    if (start === null || end === null) continue;
    for (let m = Math.max(start, now - 720); m <= Math.min(end, now); m++) months.add(m);
  }
  return months.size;
}

function experiencePart(ai: CompareAi["experience"], cvText: string, details: CvDetails, today: Date) {
  const asked = ai.months_required ? `The job asks for ${ai.months_required} months.` : "The job asks for some experience.";
  const related = details.experience.filter((e, i) => ai.relevant_entries.includes(i + 1) && provenLines(e.text, cvText));
  if (!related.length) return { value: 0, note: `${asked} We found no related experience in your CV.` };

  const months = monthsWorked(related, today);
  const undated = related.some((e) => monthsWorked([e], today) === 0);
  let value = months === 0 ? 0 : ai.months_required ? Math.min(1, months / ai.months_required) : 1;
  if (undated) value = Math.max(value, 0.5);
  const dateNote = undated ? " An entry without clear dates earns at most half." : "";
  return { value, note: `${asked} Your CV shows ${months} related months.${dateNote}` };
}

const LEVELS: EducationLevel[] = ["school", "intermediate", "diploma", "bachelor", "master", "phd"];

function educationPart(ai: CompareAi["education"], cvText: string, details: CvDetails) {
  let best = { value: 0, note: "We found no matching education in your CV." };
  details.education.forEach((entry, i) => {
    if (!provenLines(entry.text, cvText)) return;
    if (ai.level && LEVELS.indexOf(entry.level) < LEVELS.indexOf(ai.level)) return;
    const rightField = ai.fitting_entries.includes(i + 1);
    const finished = !entry.in_progress || ai.students_accepted;
    const value = rightField && finished ? 1 : rightField || finished ? 0.5 : 0;
    const note = value === 1 ? "matches what the job asks for." : finished ? "is in a different field." : "is not finished yet.";
    if (value > best.value) best = { value, note: `${entry.title} ${note}` };
  });
  return best;
}

// ---------- 6. Total ----------

const round1 = (n: number) => Math.round(n * 10) / 10;

function skillPart(list: CheckedRequirement[]) {
  const count = (s: Status) => list.filter((r) => r.status === s).length;
  return {
    value: list.reduce((sum, r) => sum + STATUS_VALUE[r.status], 0) / list.length,
    note: `${count("met")} met, ${count("partly")} partly met, ${count("not_found")} not found.`,
  };
}

// Turns the value (0 to 1) of each part into the final score. A text instead of a value means "does not apply".
export function calculateScore(results: Record<PartKey, { value: number; note: string } | string>, weights = WEIGHTS) {
  const parts: ScorePart[] = [];
  const excluded: ScoreResult["excluded"] = [];
  for (const key of Object.keys(weights) as PartKey[]) {
    const result = results[key];
    const base = { label: LABELS[key], weight: weights[key] };
    if (typeof result === "string") excluded.push({ ...base, reason: result });
    else parts.push({ key, ...base, ...result, points: round1(weights[key] * result.value) });
  }
  const applicable = parts.reduce((sum, p) => sum + p.weight, 0);
  const raw = round1(parts.reduce((sum, p) => sum + p.points, 0));
  return { score: Math.round((100 * raw) / applicable), raw, applicable, parts, excluded };
}

// Returns null when the job text has no clear required skills, because then there is nothing fair to score.
export function scoreMatch(ai: CompareAi, cvText: string, jobText: string, details: CvDetails, today = new Date()): ScoreResult | null {
  // Keep only requirements that are really in the job text, each skill once. "Required" wins over "preferred".
  const seen = new Set<string>();
  const requirements = [...ai.requirements]
    .sort((a, b) => Number(a.kind === "preferred") - Number(b.kind === "preferred"))
    .filter((r) => {
      const key = mainName(r.name);
      if (!key || seen.has(key) || !findQuote(jobText, r.job_quote)) return false;
      seen.add(key);
      return true;
    })
    .map((r) => checkRequirement(r, cvText, details));

  const required = requirements.filter((r) => r.kind === "required");
  const preferred = requirements.filter((r) => r.kind === "preferred");
  if (!required.length) return null;

  const asks = (part: { asked: boolean; job_quote: string }) => part.asked && findQuote(jobText, part.job_quote) !== null;
  const total = calculateScore({
    required: skillPart(required),
    experience: asks(ai.experience) ? experiencePart(ai.experience, cvText, details, today) : "The job does not ask for experience.",
    projects: projectPart(required),
    education: asks(ai.education) ? educationPart(ai.education, cvText, details) : "The job does not ask for education.",
    preferred: preferred.length ? skillPart(preferred) : "The job lists no preferred skills.",
  });
  return { ...total, requirements };
}
