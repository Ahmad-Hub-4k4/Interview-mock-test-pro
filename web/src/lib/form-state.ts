// Shape returned by every Server Action that is used with useActionState.
// `values` gives typed text back to the form, because React clears a form after its action runs.
export type FormState = { error?: string; success?: string; values?: Record<string, string> } | null;

// First Zod error message, for showing under a form.
export function firstError(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Invalid input.";
}
