// Checks an uploaded CV and reads its text. Every problem becomes a CvFileError with a clear message.
import { inflateRawSync } from "node:zlib";
import mammoth from "mammoth";
import { extractText, getDocumentProxy, getResolvedPDFJS } from "unpdf";
import { MAX_CV_BYTES, MAX_CV_CHARS, MAX_CV_MB, MAX_CV_PAGES, MAX_UNZIPPED_BYTES } from "@/lib/constants";
import { cleanUserText } from "@/lib/prompts";

export class CvFileError extends Error {}

const NOT_A_CV = "This is not a real PDF or DOCX file. Upload your CV as PDF or DOCX.";
const DAMAGED = "This file is damaged and could not be read. Export your CV again and upload the new file.";
const NO_TEXT = "We could not find enough text in this file to read a CV.";
const MIN_CHARS = 100;

export const CV_TYPES = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};
export type CvFileType = keyof typeof CV_TYPES;

// `text` is null when the PDF is a scan and must be read as an image.
export async function readCvFile(file: File): Promise<{ type: CvFileType; text: string | null }> {
  if (file.size === 0) throw new CvFileError("This file is empty.");
  if (file.size > MAX_CV_BYTES) throw new CvFileError(`This file is too large. The limit is ${MAX_CV_MB} MB.`);

  // Look at the content, because anyone can rename a file.
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 1024).includes("%PDF-")) {
    const text = await readPdf(bytes);
    return { type: "pdf", text: text === null ? null : checkCvText(text) };
  }
  if (bytes.subarray(0, 2).toString("latin1") === "PK") return { type: "docx", text: checkCvText(await readDocx(bytes)) };
  throw new CvFileError(NOT_A_CV);
}

// Used for normal text and for text read from a scan. The saved text is the same text that the AI sees.
export function checkCvText(raw: string): string {
  const text = cleanUserText(raw).replace(/[ \t]+/g, " ").replace(/ ?\r?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < MIN_CHARS) throw new CvFileError(NO_TEXT);
  if (text.length > MAX_CV_CHARS) {
    throw new CvFileError(`This CV is too long. The limit is ${MAX_CV_CHARS.toLocaleString("en")} characters of text.`);
  }
  return text;
}

async function readPdf(bytes: Buffer): Promise<string | null> {
  try {
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    if (pdf.numPages > MAX_CV_PAGES) throw new CvFileError(`This CV is too long. The limit is ${MAX_CV_PAGES} pages.`);

    const { text: pages } = await extractText(pdf, { mergePages: false });
    const text = pages.join("\n");
    const unreadable = text.match(/[\uFFFD\uE000-\uF8FF]/g)?.length ?? 0; // symbols from broken fonts
    if (text.trim().length < MIN_CHARS || unreadable > text.length * 0.05) return null;

    // A page with a picture and almost no text is a scanned page.
    const { OPS } = await getResolvedPDFJS();
    for (let i = 0; i < pages.length; i++) {
      if (pages[i].trim().length >= 30) continue;
      const { fnArray } = await (await pdf.getPage(i + 1)).getOperatorList();
      if (fnArray.includes(OPS.paintImageXObject)) return null;
    }
    return text;
  } catch (error) {
    if (error instanceof CvFileError) throw error;
    if ((error as Error).name === "PasswordException") {
      throw new CvFileError("This PDF has a password. Remove the password and upload it again.");
    }
    throw new CvFileError(DAMAGED);
  }
}

async function readDocx(bytes: Buffer): Promise<string> {
  try {
    checkZip(bytes);
    return (await mammoth.extractRawText({ buffer: bytes })).value;
  } catch (error) {
    throw error instanceof CvFileError ? error : new CvFileError(DAMAGED);
  }
}

// A DOCX is a ZIP file. Unpack each part with a size limit, because the sizes written in a ZIP can be false.
function checkZip(bytes: Buffer) {
  const end = bytes.lastIndexOf("PK\u0005\u0006", undefined, "latin1");
  if (end < 0) throw new CvFileError(DAMAGED);
  let left = MAX_UNZIPPED_BYTES;
  let entry = bytes.readUInt32LE(end + 16);
  let hasDocument = false;

  for (let count = bytes.readUInt16LE(end + 10); count > 0; count--) {
    const nameEnd = entry + 46 + bytes.readUInt16LE(entry + 28);
    if (bytes.toString("utf8", entry + 46, nameEnd) === "word/document.xml") hasDocument = true;

    const packedSize = bytes.readUInt32LE(entry + 20);
    const header = bytes.readUInt32LE(entry + 42);
    const start = header + 30 + bytes.readUInt16LE(header + 26) + bytes.readUInt16LE(header + 28);
    const packed = bytes.subarray(start, start + packedSize);
    const isCompressed = bytes.readUInt16LE(entry + 10) === 8;
    left -= isCompressed ? unpackedSize(packed, left) : packedSize;
    if (left <= 0) throw new CvFileError("This DOCX is too large when it is opened. Remove large pictures and try again.");

    entry = nameEnd + bytes.readUInt16LE(entry + 30) + bytes.readUInt16LE(entry + 32);
  }
  if (!hasDocument) throw new CvFileError(NOT_A_CV);
}

function unpackedSize(packed: Buffer, limit: number): number {
  try {
    return inflateRawSync(packed, { maxOutputLength: limit }).length;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ERR_BUFFER_TOO_LARGE") return Infinity;
    throw error;
  }
}
