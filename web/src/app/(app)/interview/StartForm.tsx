"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { DIFFICULTIES, INTERVIEW_TYPES, ROLES } from "@/lib/constants";
import { startInterview } from "./actions";

type Props = { defaultRole: string; matchId: string | null; matchLabel: string | null };

export function StartForm({ defaultRole, matchId, matchLabel }: Props) {
  const [state, action] = useActionState(startInterview, null);

  return (
    <form action={action} className="space-y-4">
      {matchId && (
        <>
          <input type="hidden" name="match_id" value={matchId} />
          <p className="rounded-lg bg-brand-soft p-3 text-sm">
            Questions will focus on the missing skills from your match: <strong>{matchLabel}</strong>
          </p>
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Job role</span>
          <input name="role" list="roles" required maxLength={80} defaultValue={defaultRole} className="field" />
          <datalist id="roles">
            {ROLES.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Difficulty</span>
          <select name="difficulty" defaultValue="Intermediate" className="field">
            {DIFFICULTIES.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Interview type</span>
          <select name="interview_type" defaultValue="Technical" className="field">
            {INTERVIEW_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Preparing 5 questions...">Start interview</SubmitButton>
    </form>
  );
}
