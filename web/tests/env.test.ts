import { describe, expect, it } from "vitest";
import { looksConfigured } from "@/lib/env";

describe("looksConfigured", () => {
  it("rejects empty and .env.example placeholder values", () => {
    expect(looksConfigured("", "")).toBe(false);
    expect(looksConfigured("https://your-project.supabase.co", "sb_publishable_xxx")).toBe(false);
    expect(looksConfigured("not a url", "sb_publishable_abc")).toBe(false);
  });
  it("accepts real-looking values", () => {
    expect(looksConfigured("https://abcd1234.supabase.co", "sb_publishable_AbC123")).toBe(true);
    expect(looksConfigured("http://127.0.0.1:54321", "sb_publishable_AbC123")).toBe(true);
  });
});
