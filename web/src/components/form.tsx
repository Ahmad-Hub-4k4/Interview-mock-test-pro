"use client";
// Client-side form helpers: a submit button with a loading state and a message box.
import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/form-state";

export function SubmitButton({
  children,
  pendingText = "Please wait...",
  variant = "primary",
}: {
  children: React.ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary" | "danger";
}) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "bg-brand text-white hover:bg-brand/90",
    secondary: "border border-line bg-white text-brand hover:bg-brand-soft",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[variant];

  return (
    <button
      type="submit"
      disabled={pending}
      className={`rounded-lg px-4 py-2.5 font-medium transition disabled:opacity-60 ${styles}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state?.error && !state?.success) return null;
  return (
    <p
      role="status"
      className={`rounded-lg p-3 text-sm ${state.error ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}
    >
      {state.error ?? state.success}
    </p>
  );
}
