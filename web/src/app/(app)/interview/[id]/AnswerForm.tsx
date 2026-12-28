"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { submitAnswer } from "../actions";

export function AnswerForm({ questionId }: { questionId: string }) {
  const [state, action] = useActionState(submitAnswer, null);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="question_id" value={questionId} />
      <textarea
        name="answer"
        defaultValue={state?.values?.answer}
        required
        minLength={20}
        maxLength={5000}
        rows={7}
        placeholder="Write your answer here..."
        className="field"
      />
      {state?.error && <FormMessage state={state} />}
      <SubmitButton pendingText="Evaluating your answer...">Submit answer</SubmitButton>
    </form>
  );
}
