// Builds small invented CV files for the tests: normal, scanned, locked, corrupted and oversized.
import { crc32, deflateRawSync } from "node:zlib";

export const CV_TEXT = `Sara Ahmed
sara@example.com, 0300 1234567
Education
BS Computer Science, Example University, 2022 - 2026
Skills
React, TypeScript, SQL, Git
Projects
Budget App
Built a budget tracker for students with React and stored the data in SQL.
Experience
Web Intern, Example Soft, Jun 2024 - Aug 2024
Fixed bugs in a React dashboard.`;

export const asFile = (bytes: Uint8Array | string, name = "cv.pdf") => new File([bytes as BlobPart], name);

type PdfOptions = { pages?: number; image?: boolean; locked?: boolean };

// A minimal PDF. With `image`, every page is a picture without text, like a scan.
export function makePdf(text: string, { pages = 1, image = false, locked = false }: PdfOptions = {}) {
  const stream = (dict: string, body: string) => `<< ${dict} /Length ${body.length} >>\nstream\n${body}\nendstream`;
  const lines = text.split("\n").map((line) => `(${line.replace(/[()\\]/g, "\\$&")}) Tj T*`);
  const content = image ? "q 500 0 0 700 50 50 cm /Im1 Do Q" : `BT /F1 11 Tf 14 TL 50 750 Td ${lines.join("\n")} ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${pages} /Kids [${Array.from({ length: pages }, (_, i) => `${i + 6} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    stream("", content),
    // 24 x 24 pixels, because very small pictures are drawn in another way
    stream("/Type /XObject /Subtype /Image /Width 24 /Height 24 /ColorSpace /DeviceGray /BitsPerComponent 8", "x".repeat(576)),
    ...Array.from(
      { length: pages },
      () =>
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 3 0 R >> /XObject << /Im1 5 0 R >> >> >>",
    ),
  ];

  let pdf = "%PDF-1.4\n";
  const positions = objects.map((object, i) => {
    const position = pdf.length;
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return position;
  });
  const key = "00".repeat(32);
  const encrypt = locked ? `/ID [<${"11".repeat(16)}> <${"11".repeat(16)}>] /Encrypt << /Filter /Standard /V 1 /R 2 /O <${key}> /U <${key}> /P -4 >>` : "";
  const start = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += positions.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R ${encrypt} >>\nstartxref\n${start}\n%%EOF`;
  return Buffer.from(pdf, "latin1");
}

export function makeZip(files: Record<string, string | Buffer>) {
  const parts: Buffer[] = [];
  const list: Buffer[] = [];
  let position = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content);
    const packed = deflateRawSync(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc32(data), 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    local.copy(central, 6, 4, 30);
    central.writeUInt32LE(position, 42);
    parts.push(local, Buffer.from(name), packed);
    list.push(central, Buffer.from(name));
    position += 30 + name.length + packed.length;
  }
  const count = Object.keys(files).length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(count, 8);
  end.writeUInt16LE(count, 10);
  end.writeUInt32LE(Buffer.concat(list).length, 12);
  end.writeUInt32LE(position, 16);
  return Buffer.concat([...parts, ...list, end]);
}

export function makeDocx(text: string, extra: Record<string, string | Buffer> = {}) {
  const paragraphs = text.split("\n").map((line) => `<w:p><w:r><w:t>${line}</w:t></w:r></w:p>`);
  return makeZip({
    "[Content_Types].xml": `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    "word/document.xml": `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs.join("")}</w:body></w:document>`,
    ...extra,
  });
}
