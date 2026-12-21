import { extractText } from "unpdf";
import mammoth from "mammoth";

const PDF = "application/pdf";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function cvFileType(file: File): "pdf" | "docx" | null {
  const name = file.name.toLowerCase();
  if (file.type === PDF || name.endsWith(".pdf")) return "pdf";
  if (file.type === DOCX || name.endsWith(".docx")) return "docx";
  return null;
}

// Turn an uploaded CV into plain text (max 20,000 characters for the AI prompt).
export async function extractCvText(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text = "";

  if (cvFileType(file) === "pdf") {
    const result = await extractText(bytes, { mergePages: true });
    text = result.text;
  } else {
    const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    text = result.value;
  }

  return text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, 20000);
}
