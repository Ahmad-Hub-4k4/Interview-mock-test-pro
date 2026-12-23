// The only file that talks to Gemini. To change the AI provider, change this folder.
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { AiError, toAiError } from "./errors";

// Main model first, then a backup. GEMINI_MODEL in .env.local forces one model.
const MODELS = process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : ["gemini-helium", "gemini-3.5-flash-lite"];
const FIRST_TRY_MS = 15_000; // a busy model can hang, so move on to the backup soon
const FIRST_TRY_FILE_MS = 30_000; // reading a scan takes longer
const LAST_TRY_MS = 45_000;

// `file` is an optional PDF, as base64 text.
export type AiPrompt = { system: string; prompt: string; file?: { mimeType: string; data: string } };

export function isAiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

// Gemini can refuse a format with long list limits or huge number limits as too complex.
// So we leave those out here. parseReply still checks every limit.
function answerFormat(schema: z.ZodType) {
  const json = JSON.stringify(z.toJSONSchema(schema, { io: "input" }), (key, value) =>
    key === "maxItems" || key === "minItems" || Math.abs(value) === Number.MAX_SAFE_INTEGER ? undefined : value,
  );
  return JSON.parse(json);
}

// Ask Gemini for JSON that matches `schema`. Returns checked data or throws an AiError.
export async function generateJson<T>({ system, prompt, file }: AiPrompt, schema: z.ZodType<T>): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AiError("not_configured");

  const ai = new GoogleGenAI({ apiKey });
  let lastError = new AiError("unavailable");

  for (const model of MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: file ? [{ inlineData: file }, { text: prompt }] : prompt,
        config: {
          httpOptions: { timeout: model === MODELS.at(-1) ? LAST_TRY_MS : file ? FIRST_TRY_FILE_MS : FIRST_TRY_MS },
          systemInstruction: system,
          responseMimeType: "application/json",
          responseJsonSchema: answerFormat(schema),
        },
      });
      return parseReply(response.text, schema);
    } catch (error) {
      lastError = toAiError(error);
      console.error(`Gemini ${model} failed: ${lastError.type}`); // type only: no key, CV or answer text
      if (lastError.type === "invalid_key") break; // the backup uses the same key. Limits are per model, so then the backup can help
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
