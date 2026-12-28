"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { emailAuth } from "./actions";

export function LoginForm() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [state, action] = useActionState(emailAuth, null);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="mode" value={mode} />
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Email</span>
        <input name="email" type="email" required autoComplete="email" className="field" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          className="field"
        />
      </label>

      <FormMessage state={state} />

      <div className="flex flex-col gap-3">
        <SubmitButton pendingText="Please wait...">{mode === "login" ? "Log in" : "Create account"}</SubmitButton>
        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          className="text-sm text-accent hover:underline"
        >
          {mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
        </button>
      </div>
    </form>
  );
}
