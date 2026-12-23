// The shape of one benchmark case, and the score that follows from its labels. No AI here.
import { calculateScore, namesSkill, STATUS_VALUE, WEIGHTS, type PartKey, type Status } from "@/lib/match-score";

export const TODAY = new Date("2026-12-23"); // fixed, so results do not change with the calendar

type Extra = {
  quote?: string; // the CV words that show it (needed for "partly")
  project?: string; // the CV line that shows real use in a project
  why?: string;
};
export type Label = Extra & { name: string; kind: "required" | "preferred"; status: Status };

export type Case = {
  id: number;
  title: string;
  type: string;
  scan?: string; // file in tests/fixtures. `cv` is then the true text of the picture.
  cv: string;
  job: string;
  requirements: Label[];
  experience: { months: number | null; needed: number; why?: string } | null; // null = the job does not ask. months null = no dates
  education: { value: number; why: string } | null;
};

export const must = (name: string, status: Status, extra: Extra = {}): Label => ({ name, kind: "required", status, ...extra });
export const plus = (name: string, status: Status, extra: Extra = {}): Label => ({ name, kind: "preferred", status, ...extra });

const average = (labels: Label[]) => labels.reduce((sum, l) => sum + STATUS_VALUE[l.status], 0) / labels.length;

export function expectedValues(c: Case): Record<PartKey, number | null> {
  const required = c.requirements.filter((r) => r.kind === "required");
  const preferred = c.requirements.filter((r) => r.kind === "preferred");
  const shown = required.reduce((sum, r) => sum + (r.project ? (namesSkill(r.project, r.name) ? 1 : 0.5) : 0), 0);
  const e = c.experience;
  return {
    required: average(required),
    experience: e && (e.months === null ? 0.5 : e.needed ? Math.min(1, e.months / e.needed) : e.months ? 1 : 0),
    projects: Math.min(1, shown / Math.min(3, required.length)),
    education: c.education && c.education.value,
    preferred: preferred.length ? average(preferred) : null,
  };
}

// The app's own formula, with the label values instead of AI values.
export function scoreFrom(values: Record<PartKey, number | null>, weights = WEIGHTS) {
  const part = (key: PartKey) => {
    const value = values[key];
    return value === null ? "Not asked" : { value, note: "" };
  };
  return calculateScore(
    {
      required: part("required"),
      experience: part("experience"),
      projects: part("projects"),
      education: part("education"),
      preferred: part("preferred"),
    },
    weights,
  );
}
