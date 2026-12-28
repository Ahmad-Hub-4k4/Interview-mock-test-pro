import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkCvText, readCvFile } from "@/lib/cv-text";
import { asFile, CV_TEXT, makeDocx, makePdf, makeZip } from "./cv-files";

const fixture = (name: string) => asFile(readFileSync(`tests/fixtures/${name}`), name);
const refuses = (file: File, message: RegExp) => expect(readCvFile(file)).rejects.toThrow(message);

describe("good CV files", () => {
  it("reads a PDF", async () => {
    const cv = await readCvFile(fixture("sample-cv.pdf"));
    expect(cv.type).toBe("pdf");
    expect(cv.text).toContain("React, TypeScript, SQL");
  });

  it("reads a DOCX", async () => {
    const cv = await readCvFile(fixture("sample-cv.docx"));
    expect(cv.type).toBe("docx");
    expect(cv.text).toContain("Next.js and Supabase");
  });

  it("our own test files are readable too", async () => {
    expect((await readCvFile(asFile(makePdf(CV_TEXT)))).text).toContain("Built a budget tracker");
    expect((await readCvFile(asFile(makeDocx(CV_TEXT), "cv.docx"))).text).toContain("Built a budget tracker");
  });

  it("the content decides the type, not the file name", async () => {
    expect((await readCvFile(asFile(makePdf(CV_TEXT), "cv.docx"))).type).toBe("pdf");
  });

  it("a scanned PDF has no text of its own, so it must be read as a picture", async () => {
    const scans = [asFile(makePdf("", { image: true })), fixture("scan-17-clean.pdf"), fixture("scan-18-low.pdf")];
    for (const scan of scans) expect(await readCvFile(scan)).toEqual({ type: "pdf", text: null });
  });
});

describe("bad CV files get a clear error", () => {
  it("empty", () => refuses(asFile(""), /empty/));
  it("over 4 MB", () => refuses(asFile(Buffer.alloc(4 * 1024 * 1024 + 1)), /limit is 4 MB/));
  it("a web page renamed to .pdf", () => refuses(asFile("<html>Not a CV</html>"), /not a real PDF or DOCX/));
  it("an image renamed to .pdf", () => refuses(asFile(Buffer.from("89504e470d0a1a0a", "hex")), /not a real PDF or DOCX/));
  it("a ZIP renamed to .docx", () => refuses(asFile(makeZip({ "photo.txt": "hi" }), "cv.docx"), /not a real PDF or DOCX/));
  it("a corrupted PDF", () => refuses(asFile("%PDF-1.4 broken file"), /damaged/));
  it("a PDF that was cut in half in the header", () => refuses(asFile(makePdf(CV_TEXT).subarray(0, 60)), /damaged/));
  it("a corrupted DOCX", () => refuses(asFile(makeDocx(CV_TEXT).subarray(0, 500), "cv.docx"), /damaged/));
  it("a DOCX with damaged content", () => {
    const docx = makeDocx(CV_TEXT);
    docx.fill(0xff, docx.indexOf("word/document.xml") + 17, docx.indexOf("word/document.xml") + 80);
    return refuses(asFile(docx, "cv.docx"), /damaged/);
  });
  it("a PDF with a password", () => refuses(asFile(makePdf(CV_TEXT, { locked: true })), /password/));
  it("11 pages", () => refuses(asFile(makePdf(CV_TEXT, { pages: 11 })), /limit is 10 pages/));
  it("a small DOCX that unpacks to a huge file", () => {
    const docx = makeDocx(CV_TEXT, { "word/media/big.bin": Buffer.alloc(21 * 1024 * 1024) });
    expect(docx.length).toBeLessThan(100_000);
    return refuses(asFile(docx, "cv.docx"), /too large when it is opened/);
  });
  it("almost no text", () => refuses(asFile(makeDocx("Ali"), "cv.docx"), /could not find enough text/));
  it("more than 20,000 characters is an error, never cut silently", () => {
    expect(() => checkCvText("word ".repeat(5000))).toThrow(/limit is 20,000 characters/);
  });
});
