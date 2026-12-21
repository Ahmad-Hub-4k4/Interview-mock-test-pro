import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

// Same fallback idea as app.py: try each model until one works.
// Set GEMINI_MODEL in .env.local to force one model.
const MODEL_CANDIDATES = process.env.GEMINI_MODEL
  ? [process.env.GEMINI_MODEL]
  : ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite"];

export function isAiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

// Ask Gemini for JSON that matches `schema`, then validate it with Zod.
// Without GEMINI_API_KEY (local demo), returns `mock()` instead.
export async function generateJson<T>(prompt: string, schema: z.ZodType<T>, mock: () => T): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return schema.parse(mock());

  const ai = new GoogleGenAI({ apiKey });
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  delete jsonSchema.$schema; // Gemini does not need the "$schema" key

  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { responseMimeType: "application/json", responseJsonSchema: jsonSchema, temperature: 0.4 },
      });
      return schema.parse(JSON.parse(response.text ?? ""));
    } catch (error) {
      console.error(`Gemini ${model} failed:`, String(error).slice(0, 200));
    }
  }

  throw new Error("The AI service is busy right now. Please try again in a minute.");
}
