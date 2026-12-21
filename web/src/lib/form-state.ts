// Shape returned by every Server Action that is used with useActionState.
export type FormState = { error?: string; success?: string } | null;

// First Zod error message, for showing under a form.
export function firstError(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Invalid input.";
}
