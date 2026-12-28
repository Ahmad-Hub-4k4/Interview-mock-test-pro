"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { deleteAllData, updateProfile } from "./actions";

type Profile = { full_name: string; university: string; target_role: string; feedback_language: string };

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action] = useActionState(updateProfile, null);

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Full name</span>
        <input name="full_name" defaultValue={profile.full_name} maxLength={100} className="field" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">University (optional)</span>
        <input name="university" defaultValue={profile.university} maxLength={120} className="field" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Target role</span>
        <input name="target_role" defaultValue={profile.target_role} maxLength={80} placeholder="e.g. Web Developer" className="field" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">AI feedback language</span>
        <select name="feedback_language" defaultValue={profile.feedback_language} className="field">
          <option value="en">English</option>
          <option value="roman_urdu">Roman Urdu</option>
        </select>
      </label>
      <div className="space-y-3 sm:col-span-2">
        <FormMessage state={state} />
        <SubmitButton pendingText="Saving...">Save profile</SubmitButton>
      </div>
    </form>
  );
}

export function DeleteDataForm() {
  const [state, action] = useActionState(deleteAllData, null);

  return (
    <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <input name="confirm" placeholder="Type DELETE" className="field sm:max-w-xs" autoComplete="off" />
      <SubmitButton variant="danger" pendingText="Deleting...">
        Delete my data
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
