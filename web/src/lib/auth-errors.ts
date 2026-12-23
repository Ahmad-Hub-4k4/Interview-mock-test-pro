// Turn Supabase login errors into clear messages.
// Codes: https://supabase.com/docs/guides/auth/debugging/error-codes
const MESSAGES: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  email_not_confirmed: "Your email is not confirmed yet. Open the link we sent you, then log in.",
  user_already_exists: "This email already has an account. Please log in.",
  email_exists: "This email already has an account. Please log in.",
  weak_password: "This password is too weak. Use a longer one with letters and numbers.",
  email_address_invalid: "This email address cannot be used. Please try another one.",
  email_address_not_authorized: "We cannot send email to this address yet. Please use Continue with Google.",
  over_email_send_rate_limit: "Too many emails were sent. Please try again in an hour, or use Continue with Google.",
  over_request_rate_limit: "Too many attempts. Please wait a few minutes and try again.",
  signup_disabled: "New accounts are closed right now.",
  email_provider_disabled: "Email login is switched off. Please use Continue with Google.",
};

export function authErrorMessage(error: { name: string; code?: string }) {
  if (error.name === "AuthRetryableFetchError") {
    return "The login service could not be reached. Check your internet and try again.";
  }
  return MESSAGES[error.code ?? ""] ?? "Something went wrong. Please try again.";
}
