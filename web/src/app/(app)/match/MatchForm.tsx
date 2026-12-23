"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { MAX_CV_MB } from "@/lib/constants";
import { analyzeMatch } from "./actions";

type SavedCv = { id: string; file_name: string };

export function MatchForm({ savedCvs }: { savedCvs: SavedCv[] }) {
  const [state, action] = useActionState(analyzeMatch, null);

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Upload CV (PDF or DOCX, max {MAX_CV_MB} MB)</span>
          <input name="cv_file" type="file" accept=".pdf,.docx" className="field" />
        </label>
        {savedCvs.length > 0 && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium">...or use a saved CV</span>
            <select name="saved_cv_id" className="field" defaultValue={savedCvs[0].id}>
              {savedCvs.map((cv) => (
                <option key={cv.id} value={cv.id}>
                  {cv.file_name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Job title</span>
          <input
            name="job_title"
            defaultValue={state?.values?.job_title}
            maxLength={120}
            placeholder="e.g. Junior React Developer"
            className="field"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Company (optional)</span>
          <input name="company" defaultValue={state?.values?.company} maxLength={120} className="field" />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Job description</span>
        <textarea
          name="job_description"
          defaultValue={state?.values?.job_description}
          required
          minLength={100}
          maxLength={15000}
          rows={8}
          placeholder="Paste the full job description here..."
          className="field"
        />
      </label>

      <FormMessage state={state} />
      <SubmitButton pendingText="Analyzing your CV... (about 15 seconds)">Analyze match</SubmitButton>
    </form>
  );
}
