import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cvFileType, extractCvText } from "@/lib/cv-text";

function fixture(name: string, type: string) {
  return new File([readFileSync(`tests/fixtures/${name}`)], name, { type });
}

describe("extractCvText", () => {
  it("reads a PDF", async () => {
    const text = await extractCvText(fixture("sample-cv.pdf", "application/pdf"));
    expect(text).toContain("React, TypeScript, SQL");
  });

  it("reads a DOCX", async () => {
    const file = fixture("sample-cv.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    expect(await extractCvText(file)).toContain("Next.js and Supabase");
  });

  it("rejects other file types", () => {
    expect(cvFileType(new File(["x"], "cv.png", { type: "image/png" }))).toBeNull();
  });
});
