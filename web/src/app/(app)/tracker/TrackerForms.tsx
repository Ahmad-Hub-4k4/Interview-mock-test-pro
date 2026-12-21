"use client";

import { useActionState, useRef } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { APPLICATION_STATUSES } from "@/lib/constants";
import { addApplication, updateApplicationStatus } from "./actions";

export function AddApplicationForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(async (prev: Parameters<typeof addApplication>[0], data: FormData) => {
    const result = await addApplication(prev, data);
    if (result?.success) formRef.current?.reset();
    return result;
  }, null);

  return (
    <form ref={formRef} action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Company *</span>
        <input name="company" required maxLength={120} className="field" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Role *</span>
        <input name="role" required maxLength={120} className="field" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Job link</span>
        <input name="job_link" type="url" maxLength={500} placeholder="https://" className="field" />
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Status</span>
          <select name="status" defaultValue="saved" className="field capitalize">
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Deadline</span>
          <input name="deadline" type="date" className="field" />
        </label>
      </div>
      <label className="block sm:col-span-2">
        <span className="mb-1 block text-sm font-medium">Notes</span>
        <textarea name="notes" rows={2} maxLength={2000} className="field" />
      </label>
      <div className="space-y-3 sm:col-span-2">
        <FormMessage state={state} />
        <SubmitButton pendingText="Saving...">Add application</SubmitButton>
      </div>
    </form>
  );
}

// Changing the dropdown saves immediately.
export function StatusSelect({ id, status }: { id: string; status: string }) {
  return (
    <form action={updateApplicationStatus.bind(null, id)}>
      <select
        name="status"
        defaultValue={status}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        aria-label="Change status"
        className="rounded-lg border border-line bg-white px-2 py-1 text-sm capitalize"
      >
        {APPLICATION_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </form>
  );
}
