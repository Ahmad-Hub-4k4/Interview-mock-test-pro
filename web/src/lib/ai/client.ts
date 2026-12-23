// The only file that talks to Gemini. To change the AI provider, change this folder.
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { AiError, toAiError } from "./errors";

// Main model first, then a backup. GEMINI_MODEL in .env.local forces one model.
const MODELS = process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : ["gemini-helium", "gemini-3.5-flash-lite"];
const FIRST_TRY_MS = 15_000; // a busy model can hang, so move on to the backup soon
const LAST_TRY_MS = 45_000;

export type AiPrompt = { system: string; prompt: string };

export function isAiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

// Ask Gemini for JSON that matches `schema`. Returns checked data or throws an AiError.
export async function generateJson<T>({ system, prompt }: AiPrompt, schema: z.ZodType<T>): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AiError("not_configured");

  const ai = new GoogleGenAI({ apiKey });
  let lastError = new AiError("unavailable");

  for (const model of MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          httpOptions: { timeout: model === MODELS.at(-1) ? LAST_TRY_MS : FIRST_TRY_MS },
          systemInstruction: system,
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(schema, { io: "input" }),
        },
      });
      return parseReply(response.text, schema);
    } catch (error) {
      lastError = toAiError(error);
      console.error(`Gemini ${model} failed: ${lastError.type}`); // type only: no key, CV or answer text
      if (lastError.type === "invalid_key" || lastError.type === "rate_limited") break; // a retry cannot help
    }
  }
  throw lastError;
}

function parseReply<T>(text: string | undefined, schema: z.ZodType<T>): T {
  try {
    return schema.parse(JSON.parse(text ?? ""));
  } catch {
    throw new AiError("bad_output");
  }
}
