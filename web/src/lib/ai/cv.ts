// The three AI steps of CV Match. None of them gives a score.
import { generateJson } from "@/lib/ai/client";
import { keepProven } from "@/lib/match-score";
import { comparePrompt, cvDetailsPrompt, scanPrompt } from "@/lib/prompts";
import { CompareAiSchema, CvDetailsAiSchema, ScanSchema, type CvDetails } from "@/lib/schemas";

export async function readScan(file: File): Promise<string> {
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  return (await generateJson(scanPrompt({ mimeType: "application/pdf", data }), ScanSchema)).text;
}

export async function readCvDetails(cvText: string): Promise<CvDetails> {
  const details = await generateJson(cvDetailsPrompt(cvText), CvDetailsAiSchema);
  return keepProven({ ...details, removed_skills: [] }, cvText);
}

export function compareWithJob(cvText: string, details: CvDetails, jobText: string) {
  return generateJson(comparePrompt(cvText, details, jobText), CompareAiSchema);
}
