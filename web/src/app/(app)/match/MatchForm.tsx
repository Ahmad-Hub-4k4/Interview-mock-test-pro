"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { MAX_CV_MB, MAX_CV_PAGES } from "@/lib/constants";
import { analyzeMatch } from "./actions";
import { uploadCv } from "./cv/actions";

export function UploadForm() {
  const [state, action] = useActionState(uploadCv, null);

  return (
    <form action={action} className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">
          Upload a CV (PDF or DOCX, max {MAX_CV_MB} MB and {MAX_CV_PAGES} pages)
        </span>
        <input name="cv_file" type="file" accept=".pdf,.docx" required className="field" />
      </label>
      <p className="text-xs text-muted">
        Google Gemini reads your CV. We remove email and phone numbers from the text first. A scanned CV is sent as a
        full picture, so nothing can be removed from it.
      </p>
      <FormMessage state={state} />
      <SubmitButton pendingText="Reading your CV... (up to a minute)">Upload and read CV</SubmitButton>
    </form>
  );
}

export function MatchForm({ cvs, selectedId }: { cvs: { id: string; file_name: string }[]; selectedId: string }) {
  const [state, action] = useActionState(analyzeMatch, null);

  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">CV</span>
        <select name="cv_id" className="field" key={state?.values?.cv_id} defaultValue={state?.values?.cv_id ?? selectedId}>
          {cvs.map((cv) => (
            <option key={cv.id} value={cv.id}>
              {cv.file_name}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Job title</span>
          <input
            name="job_title"
            defaultValue={state?.values?.job_title}
            maxLength={120}
            placeholder="Any title, e.g. Junior React Developer"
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
      <SubmitButton pendingText="Comparing your CV with the job... (up to a minute)">Analyze match</SubmitButton>
    </form>
  );
}
