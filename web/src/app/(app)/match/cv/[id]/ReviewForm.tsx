"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { Card } from "@/components/ui";
import { namesSkill, provenLines } from "@/lib/match-score";
import { EDUCATION_LEVELS, type CvDetails, type EducationLevel } from "@/lib/schemas";
import { readSavedCv, saveReview } from "../actions";

export function ReadCvForm({ cvId }: { cvId: string }) {
  const [state, action] = useActionState(readSavedCv.bind(null, cvId), null);
  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <SubmitButton pendingText="Reading your CV... (up to a minute)">Read my CV details</SubmitButton>
    </form>
  );
}

type Lists = Pick<CvDetails, "education" | "experience" | "projects">;

// The user's edits stay in `details`. The form sends them as one JSON value.
export function ReviewForm({ cvId, cvText, details: saved }: { cvId: string; cvText: string; details: CvDetails }) {
  const [state, action] = useActionState(saveReview.bind(null, cvId), null);
  const [details, setDetails] = useState(saved);
  const [newSkill, setNewSkill] = useState("");

  function change<K extends keyof Lists>(list: K, index: number, values: Partial<Lists[K][number]>) {
    setDetails((d) => ({ ...d, [list]: d[list].map((item, i) => (i === index ? { ...item, ...values } : item)) }));
  }
  const add = <K extends keyof Lists>(list: K, item: Lists[K][number]) => setDetails((d) => ({ ...d, [list]: [...d[list], item] }));
  const remove = (list: keyof Lists, index: number) => setDetails((d) => ({ ...d, [list]: d[list].filter((_, i) => i !== index) }));

  function addSkill() {
    const skill = newSkill.trim();
    if (skill && !details.skills.includes(skill)) setDetails((d) => ({ ...d, skills: [...d.skills, skill] }));
    setNewSkill("");
  }

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="details" value={JSON.stringify(details)} />
      <p className="text-sm text-muted">
        Correct anything that is wrong, then press Save. Points need proof in your CV: if you add something here that is
        not written in your CV, it earns no points until you add it to your CV and upload it again.
      </p>

      <Card>
        <h2 className="mb-3 font-semibold">Skills</h2>
        <ul className="mb-3 flex flex-wrap gap-2">
          {details.skills.map((skill) => {
            const inCv = namesSkill(cvText, skill);
            return (
              <li key={skill} className={`rounded-full py-1 pl-3 pr-1 text-sm ${inCv ? "bg-brand-soft" : "bg-amber-50 text-amber-900"}`}>
                {skill}
                {!inCv && " (not in your CV)"}
                <button
                  type="button"
                  aria-label={`Remove ${skill}`}
                  onClick={() => setDetails((d) => ({ ...d, skills: d.skills.filter((s) => s !== skill) }))}
                  className="ml-1 rounded-full px-2 hover:bg-white"
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex gap-2">
          <input
            aria-label="New skill"
            value={newSkill}
            maxLength={60}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault(); // add the skill instead of saving the form
              addSkill();
            }}
            placeholder="Add a skill"
            className="field"
          />
          <button type="button" onClick={addSkill} className="rounded-lg border border-line px-4 font-medium hover:bg-brand-soft">
            Add
          </button>
        </div>
      </Card>

      <Section title="Education" onAdd={() => add("education", { title: "", school: "", level: "bachelor", in_progress: false, text: "" })}>
        {details.education.map((e, i) => (
          <Entry key={i} name={e.title} text={e.text} cvText={cvText} onText={(text) => change("education", i, { text })} onRemove={() => remove("education", i)}>
            <Field label="Degree and field" value={e.title} onChange={(title) => change("education", i, { title })} required />
            <Field label="School or university" value={e.school} onChange={(school) => change("education", i, { school })} />
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Level</span>
              <select className="field" value={e.level} onChange={(ev) => change("education", i, { level: ev.target.value as EducationLevel })}>
                {EDUCATION_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {LEVEL_NAMES[level]}
                  </option>
                ))}
              </select>
            </label>
            <Check label="Not finished yet" checked={e.in_progress} onChange={(in_progress) => change("education", i, { in_progress })} />
          </Entry>
        ))}
      </Section>

      <Section title="Experience" onAdd={() => add("experience", { title: "", company: "", start: "", end: "", text: "" })}>
        {details.experience.map((e, i) => (
          <Entry key={i} name={e.title} text={e.text} cvText={cvText} onText={(text) => change("experience", i, { text })} onRemove={() => remove("experience", i)}>
            <Field label="Job title" value={e.title} onChange={(title) => change("experience", i, { title })} required />
            <Field label="Company" value={e.company} onChange={(company) => change("experience", i, { company })} />
            <Field label="Start month" month value={e.start} onChange={(start) => change("experience", i, { start })} />
            {e.end !== "present" && <Field label="End month" month value={e.end} onChange={(end) => change("experience", i, { end })} />}
            <Check label="I still work here" checked={e.end === "present"} onChange={(yes) => change("experience", i, { end: yes ? "present" : "" })} />
          </Entry>
        ))}
      </Section>

      <Section title="Projects" onAdd={() => add("projects", { title: "", text: "" })}>
        {details.projects.map((p, i) => (
          <Entry key={i} name={p.title} text={p.text} cvText={cvText} onText={(text) => change("projects", i, { text })} onRemove={() => remove("projects", i)}>
            <Field label="Project name" value={p.title} onChange={(title) => change("projects", i, { title })} required />
          </Entry>
        ))}
      </Section>

      <FormMessage state={state} />
      <SubmitButton pendingText="Saving...">Save and continue</SubmitButton>
    </form>
  );
}

const LEVEL_NAMES: Record<EducationLevel, string> = {
  school: "School (Matric / O-Level)",
  intermediate: "Intermediate (FSc / A-Level)",
  diploma: "Diploma (DAE) or associate degree",
  bachelor: "Bachelor",
  master: "Master",
  phd: "PhD",
};

function Section({ title, onAdd, children }: { title: string; onAdd: () => void; children: React.ReactNode[] }) {
  return (
    <Card>
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children.length === 0 && <p className="mb-3 text-sm text-muted">Nothing found in your CV.</p>}
      <div className="space-y-4">{children}</div>
      <button type="button" onClick={onAdd} className="mt-3 text-sm font-medium text-accent hover:underline">
        + Add {title.toLowerCase()}
      </button>
    </Card>
  );
}

type EntryProps = {
  name: string;
  text: string;
  cvText: string;
  onText: (text: string) => void;
  onRemove: () => void;
  children: React.ReactNode;
};

function Entry({ name, text, cvText, onText, onRemove, children }: EntryProps) {
  const lines = text.split("\n").filter((line) => line.trim()).length;
  const proven = provenLines(text, cvText).split("\n").filter(Boolean).length;
  return (
    <div className="rounded-lg border border-line p-3">
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
      <label className="mt-3 block text-sm">
        <span className="mb-1 block font-medium">Lines from your CV</span>
        <textarea className="field" rows={3} maxLength={2000} value={text} onChange={(e) => onText(e.target.value)} />
      </label>
      {(proven === 0 || proven < lines) && (
        <p className="mt-1 text-xs text-amber-800">
          {proven === 0 ? "These lines are not in your CV, so this entry earns no points." : "Lines that are not in your CV earn no points."}
        </p>
      )}
      <button type="button" onClick={onRemove} aria-label={`Remove ${name || "entry"}`} className="mt-2 text-sm text-red-700 hover:underline">
        Remove
      </button>
    </div>
  );
}

type FieldProps = { label: string; value: string; onChange: (value: string) => void; month?: boolean; required?: boolean };

function Field({ label, value, onChange, month, required }: FieldProps) {
  // Some browsers show a month box as plain text, so the pattern checks the format there.
  const monthProps = month ? { type: "month", pattern: "[0-9]{4}-[0-9]{2}", placeholder: "YYYY-MM" } : { maxLength: 150 };
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      <input className="field" value={value} required={required} onChange={(e) => onChange(e.target.value)} {...monthProps} />
    </label>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
