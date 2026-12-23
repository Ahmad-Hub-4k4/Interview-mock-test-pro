import { describe, expect, it } from "vitest";
import { ATS_LIMITS, checkReadability } from "@/lib/cv-check";
import { withoutContact } from "@/lib/prompts";
import { CV_TEXT } from "./cv-files";
import { mockDetails } from "./mock-ai";

const problems = (text: string, fromScan = false, details = mockDetails()) =>
  checkReadability(text, fromScan, details)
    .filter((o) => !o.ok)
    .map((o) => o.text)
    .join(" ");

describe("readability checks", () => {
  it("finds no problem in a complete CV", () => {
    expect(problems(`${CV_TEXT}\n${"More text. ".repeat(60)}`)).toBe("");
  });
  it("names what is missing", () => {
    const text = problems("Ali Khan\nReact and SQL", true);
    for (const word of ["picture", "email", "phone", "Education, Skills, Experience or Projects", "words"]) expect(text).toContain(word);
  });
  it("reports experience without dates", () => {
    const [job] = mockDetails().experience;
    expect(problems(CV_TEXT, false, mockDetails({ experience: [{ ...job, end: "" }] }))).toMatch(/start and end month: 1/);
  });
  it("says clearly that it is not an ATS score", () => {
    expect(ATS_LIMITS).toMatch(/not an ATS score/);
    expect(ATS_LIMITS).toMatch(/still be read wrongly or rejected/);
  });
});

it("contact details are removed before the AI sees the text, but years stay", () => {
  const sent = withoutContact(CV_TEXT, ["Example University"]);
  expect(sent).not.toMatch(/sara@example|0300|Example University/);
  expect(sent).toContain("2022 - 2026");
  expect(withoutContact("+92 300 1234567 and 0300-1234567")).toBe("[phone] and [phone]");
});
