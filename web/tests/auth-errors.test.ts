import { describe, expect, it } from "vitest";
import { authErrorMessage } from "@/lib/auth-errors";

describe("authErrorMessage", () => {
  it("separates a wrong password, an unconfirmed email and no internet", () => {
    expect(authErrorMessage({ name: "AuthApiError", code: "invalid_credentials" })).toMatch(/Wrong email or password/);
    expect(authErrorMessage({ name: "AuthApiError", code: "email_not_confirmed" })).toMatch(/not confirmed/);
    expect(authErrorMessage({ name: "AuthRetryableFetchError" })).toMatch(/could not be reached/);
  });
  it("hides unknown technical errors", () => {
    expect(authErrorMessage({ name: "AuthApiError", code: "new_code" })).toBe("Something went wrong. Please try again.");
  });
});
