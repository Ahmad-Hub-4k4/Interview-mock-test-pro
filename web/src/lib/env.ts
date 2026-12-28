// Public values (safe in the browser). The Gemini key is read only in lib/ai.ts on the server.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

// True only for real-looking values. The placeholders from .env.example count as "not configured",
// so the app shows the setup notice instead of failing to reach a fake server.
export function looksConfigured(url: string, key: string) {
  if (!url || !key) return false;
  if (url.includes("your-project") || key.endsWith("_xxx")) return false;
  try {
    return ["http:", "https:"].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

export const isSupabaseConfigured = looksConfigured(supabaseUrl, supabaseKey);
