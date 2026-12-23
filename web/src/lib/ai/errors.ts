// Every AI failure becomes one AiError, so the app can say honestly what went wrong.
import { ApiError } from "@google/genai";

const NOT_SET_UP = "AI is not set up correctly, so nothing was analysed. Please contact the site owner.";
const NOT_REACHED = "The AI service could not be reached. Please try again in a minute.";

export const AI_MESSAGES = {
  not_configured: NOT_SET_UP,
  invalid_key: NOT_SET_UP,
  rate_limited: "The AI service has too many requests right now. Please try again in a few minutes.",
  network: NOT_REACHED,
  unavailable: NOT_REACHED,
  rejected: "The AI service did not accept this request, so nothing was analysed. Please contact the site owner.",
  bad_output: "The AI reply was not usable. Please try again.",
};
export type AiErrorType = keyof typeof AI_MESSAGES;

export class AiError extends Error {
  constructor(public type: AiErrorType) {
    super(AI_MESSAGES[type]);
  }
}

// Turn an error from the Gemini SDK into our own type.
export function toAiError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  if (!(error instanceof ApiError)) return new AiError("network"); // no answer at all: offline or timeout

  // Gemini reports a wrong key as 400 with this text, not as 401.
  const badKey = error.status === 400 && /api key/i.test(error.message);
  if (badKey || error.status === 401 || error.status === 403) return new AiError("invalid_key");
  if (error.status === 429) return new AiError("rate_limited");
  if (error.status === 400) return new AiError("rejected"); // a mistake in our request, not a busy service
  return new AiError("unavailable");
}

// Text for the user. Unknown errors never show technical details.
export function aiErrorMessage(error: unknown) {
  return error instanceof AiError ? error.message : "Something went wrong. Please try again.";
}
