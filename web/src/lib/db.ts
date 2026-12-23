import type { PostgrestSingleResponse } from "@supabase/supabase-js";
import { z } from "zod";

// Return the data of a Supabase query, or throw so that error.tsx is shown.
// Without this, a failed query looks the same as "you have no data yet".
export function unwrap<T>(result: PostgrestSingleResponse<T>): T {
  throwIfError(result.error);
  return result.data as T;
}

export const DB_ERROR = "The database could not be reached. Please try again.";

export function throwIfError(error: { code?: string } | null) {
  if (!error) return;
  console.error("Database error:", error.code || "no code"); // code only: messages can contain user data
  throw new Error("Database request failed.");
}

// Ids come from the address bar, so check them before asking the database.
export function isUuid(value: unknown): value is string {
  return z.uuid().safeParse(value).success;
}
