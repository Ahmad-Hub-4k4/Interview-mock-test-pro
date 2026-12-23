// The rules for evidence and points. No AI is used: the tests play the part of a good, wrong or cheating AI.
import { describe, expect, it } from "vitest";
import { checkRequirement, findQuote, keepProven, monthsWorked, namesOtherForm, namesSkill, scoreMatch, showsUse } from "@/lib/match-score";
import type { CompareAi, CvDetails } from "@/lib/schemas";
import { CV_TEXT } from "./cv-files";
import { mockCompare, mockDetails, mockRequirement as req } from "./mock-ai";

const JOB = "We need React, TypeScript, SQL, Docker and Git. AWS is a plus. 1 year of experience. A Bachelor degree in Computer Science.";
const TODAY = new Date("2026-12-23");
const PROJECT_LINE = "Built a budget tracker for students with React and stored the data in SQL.";
const check = (r: CompareAi["requirements"][number], cv = CV_TEXT, details = mockDetails()) => checkRequirement(r, cv, details);
const score = (ai: CompareAi, details: CvDetails = mockDetails(), cv = CV_TEXT) => scoreMatch(ai, cv, JOB, details, TODAY)!;
const part = (result: ReturnType<typeof score>, key: string) => result.parts.find((p) => p.key === key)!;

describe("findQuote", () => {
  it("ignores case, spacing and line breaks, and returns the CV's own words", () => {
    expect(findQuote("Built a site with\nNext.js  and Supabase.", '"built a site with next.js and supabase"')?.text).toBe(
      "Built a site with\nNext.js  and Supabase",
    );
  });
  it("refuses invented text and parts of words", () => {
    expect(findQuote(CV_TEXT, "Docker")).toBeNull();
    expect(findQuote("I know JavaScript", "Java")).toBeNull();
    expect(findQuote(CV_TEXT, "  ")).toBeNull();
  });
});

describe("namesSkill", () => {
  it.each([
    ["React.js", "React"], ["ReactJS developer", "react"], ["NodeJS", "Node.js"], ["PostgreSQL", "Postgres"],
    ["REST APIs", "REST API"], ["C++ and C#", "C++"], ["MySQL database", "PostgreSQL or MySQL"], ["Worked in C.", "C"], ["C# and .NET", ".NET"],
  ])("%s names %s", (text, skill) => expect(namesSkill(text, skill)).toBe(true));
  it.each([["JavaScript", "Java"], ["Next.js", "JavaScript"], ["C++", "C"], ["MySQL", "SQL"], ["Next.js", "React"]])(
    "%s does not name %s",
    (text, skill) => expect(namesSkill(text, skill)).toBe(false),
  );
});

describe("namesOtherForm: the same action word in another form", () => {
  it.each([
    ["Helped install rooftop solar panels at 15 houses.", "Solar panel installation"],
    ["Installed solar panels.", "Solar panel installation"],
    ["Installing solar panels for homes", "Solar panel installation"],
    ["Solar panels were installed on time", "Solar panel installation"],
    ["Installation of solar panels", "Solar panels installation"],
    ["Managed inventory for two shops", "Inventory management"],
    ["Analysed sales data in Excel", "Data analysis"],
    ["Maintained office network", "Network maintenance"],
  ])("%s shows %s", (text, skill) => expect(namesOtherForm(text, skill)).toBe(true));

  it.each([
    ["Fitted solar panels at 15 houses", "Solar panel installation"], // another word, only similar in meaning
    ["Sold solar panels to 15 customers", "Solar panel installation"],
    ["Installed water pumps at 15 houses", "Solar panel installation"],
    ["Installed Windows and cleaned solar panels", "Solar panel installation"], // the action belongs to another thing
    ["Installed Windows. Solar panels are my hobby", "Solar panel installation"],
    ["Managed a project team", "Project management"],
    ["Developed a business website", "Business development"],
    ["Customers reacted well", "React"], // one-word skills need the exact name
    ["Excelled in sports", "Excel"],
    ["Expressed my ideas clearly", "Express"],
    ["Opened a bank account", "Accounting"],
  ])("%s does not show %s", (text, skill) => expect(namesOtherForm(text, skill)).toBe(false));
});

describe("another word form in the score", () => {
  const solar = (quote: string, status: "met" | "partly" = "met") => req("Solar panel installation", { quote, status });
  it("gives met with the CV's own words, and says why", () => {
    const line = "Helped install rooftop solar panels at 15 houses";
    expect(check(solar(line), line)).toMatchObject({ status: "met", quote: line, note: "Your CV shows this in another form of the same words." });
  });
  it("never raises the status that the AI gave", () => {
    expect(check(solar("Installed solar panels", "partly"), "Installed solar panels").status).toBe("partly");
  });
  it("gives no full points when the CV denies it", () => {
    expect(check(solar("install solar panels"), "I plan to install solar panels.").status).toBe("not_found");
    expect(check(solar("install solar panels"), "I did not install solar panels.").status).toBe("partly");
    expect(check(solar("Installed solar panels"), "Installed solar panels.\nI have not installed solar panels.").status).not.toBe("met");
  });
  it("counts a real project line", () => {
    const line = "Installed solar panels on the roof of our college lab.";
    const details = mockDetails({ projects: [{ title: "Lab", text: line }] });
    expect(check({ ...solar(line), project_quote: line }, line, details).project).toEqual({ value: 1, quote: line });
  });
});

describe("status of one requirement", () => {
  it("met: a real quote that names the skill", () => {
    expect(check(req("React"))).toMatchObject({ status: "met", quote: "React" });
    expect(check(req(".NET"), "Skills: C#, .NET")).toMatchObject({ status: "met", quote: ".NET" });
  });
  it("not found: an invented quote, no quote, or a quote that is too long", () => {
    expect(check(req("Docker", { quote: "Deployed with Docker" }))).toMatchObject({ status: "not_found", quote: null });
    expect(check(req("React", { quote: "" })).status).toBe("not_found");
    expect(check(req("React", { quote: CV_TEXT })).status).toBe("not_found");
  });
  it("partly: a real quote that does not name the skill, even when the AI says met", () => {
    expect(check(req("Redux", { quote: "React" })).status).toBe("partly");
  });
  it("the AI can lower a status but never raise it", () => {
    expect(check(req("React", { status: "partly" })).status).toBe("partly");
    expect(check(req("React", { status: "not_found" })).status).toBe("not_found");
  });
  it("a plan to learn is not a skill, also across a wrapped line", () => {
    for (const cv of ["I plan to learn Docker soon.", "I plan to\nlearn Docker soon.", "Currently learning Docker"]) {
      expect(check(req("Docker"), cv).status).toBe("not_found");
    }
  });
  it("claimed in one line and denied in another is only partly met", () => {
    expect(check(req("Docker"), "Skills: Docker, Git\nI have not used Docker at work.").status).toBe("partly");
  });
  it("a skill that the user removed earns nothing", () => {
    expect(check(req("React"), CV_TEXT, mockDetails({ removed_skills: ["React.js"] })).status).toBe("not_found");
  });
  it("a skill that the user added, but is not in the CV, earns nothing", () => {
    const details = mockDetails({ skills: ["Docker"] });
    expect(check(req("Docker"), CV_TEXT, details).status).toBe("not_found");
  });
});

describe("project points need real use", () => {
  const withProject = (text: string) => {
    const cv = `Skills: React, SQL, Docker\nShop\n${text}`;
    return score(
      mockCompare(["React", "SQL", "Docker"].map((s) => req(s, { project_quote: text }))),
      mockDetails({ skills: ["React", "SQL", "Docker"], projects: [{ title: "Shop", text }] }),
      cv,
    );
  };

  it.each(["React, SQL, Docker", "Tech stack: React, SQL, Docker used", "Used React, SQL and Docker", "React React React SQL SQL Docker"])(
    "a list of names earns 0: %s",
    (text) => expect(part(withProject(text), "projects").points).toBe(0),
  );
  it("a sentence that says what was built earns points", () => {
    expect(part(withProject("Built an online shop for my uncle with React, SQL and Docker"), "projects").points).toBe(15);
  });
  it("each skill counts once, even when several projects repeat it", () => {
    const line = "Built a React page for the library.";
    const text = `${line}\nBuilt a React page for the canteen.`;
    const ai = mockCompare([req("React", { project_quote: line }), req("React.js", { project_quote: line }), req("SQL"), req("Docker")]);
    const result = score(ai, mockDetails({ projects: [{ title: "A", text }, { title: "B", text }] }), `React, SQL\n${text}\n${text}`);
    expect(part(result, "projects").points).toBe(5); // 1 of 3 skills
  });
  it("a line from outside the projects does not count", () => {
    const quote = "Fixed bugs in a React dashboard.";
    expect(check(req("React", { project_quote: quote })).project).toBeNull();
  });
  it("project text that the user typed, but is not in the CV, does not count", () => {
    const text = "Built a big hospital system with Docker.";
    const result = check(req("Docker", { quote: "", project_quote: text }), CV_TEXT, mockDetails({ projects: [{ title: "X", text }] }));
    expect(result).toMatchObject({ status: "not_found", project: null });
  });
  it("a skill the CV names must also be named in the project line", () => {
    expect(check(req("Git", { project_quote: PROJECT_LINE })).project).toBeNull();
    expect(check(req("React", { project_quote: PROJECT_LINE })).project).toEqual({ value: 1, quote: PROJECT_LINE });
  });
  it("one-letter skills do not break the word count", () => {
    expect(showsUse("Created a course calculator for students in C", ["C"])).toBe(true);
  });
});

describe("experience and education", () => {
  const asks = (months: number, entries = [1]) =>
    mockCompare([req("React")], {
      experience: { asked: true, months_required: months, job_quote: "1 year of experience", relevant_entries: entries },
    });
  const job = (start: string, end: string) => ({ title: "Intern", company: "", start, end, text: "Fixed bugs in a React dashboard." });

  it("overlapping months count once", () => {
    expect(monthsWorked([{ start: "2024-01", end: "2024-06" }, { start: "2024-04", end: "2024-09" }], TODAY)).toBe(9);
    expect(monthsWorked([{ start: "2026-11", end: "present" }], TODAY)).toBe(2);
    expect(monthsWorked([{ start: "", end: "2024-06" }], TODAY)).toBe(0);
  });
  it("points follow the related months", () => {
    expect(part(score(asks(12)), "experience").points).toBe(3.8); // 3 of 12 months
    expect(part(score(asks(0)), "experience").points).toBe(15);
    expect(part(score(asks(12, [])), "experience").points).toBe(0);
  });
  it("an entry without dates earns at most half", () => {
    expect(part(score(asks(12), mockDetails({ experience: [job("", "")] })), "experience").value).toBe(0.5);
  });
  it("experience that is not in the CV text earns nothing", () => {
    const fake = { ...job("2015-01", "2024-01"), text: "Senior engineer at Example Bank" };
    expect(part(score(asks(12), mockDetails({ experience: [fake] })), "experience").points).toBe(0);
  });

  const wants = (changes: Partial<CompareAi["education"]>) =>
    mockCompare([req("React")], {
      education: { asked: true, level: "bachelor", students_accepted: false, job_quote: "A Bachelor degree", fitting_entries: [1], ...changes },
    });
  it("a degree in progress earns half, or all when students are accepted", () => {
    expect(part(score(wants({})), "education").value).toBe(0.5);
    expect(part(score(wants({ students_accepted: true })), "education").value).toBe(1);
  });
  it("a lower level than asked earns nothing", () => {
    expect(part(score(wants({ level: "master" })), "education").value).toBe(0);
  });
});

describe("raw points and the score out of 100", () => {
  it("removes the parts the job does not ask for and scales the rest", () => {
    const result = score(mockCompare([req("React", { project_quote: PROJECT_LINE }), req("Docker", { quote: "" })]));
    // required 25 of 50, projects 1 of 2 skills = 7.5 of 15 -> 32.5 of 65
    expect(result).toMatchObject({ raw: 32.5, applicable: 65, score: 50 });
    expect(result.excluded.map((e) => e.label)).toEqual(["Experience", "Education", "Preferred skills"]);
  });
  it("uses 100 points when the job asks for everything", () => {
    const ai = mockCompare([req("React"), req("AWS", { kind: "preferred", quote: "" })], {
      experience: { asked: true, months_required: 0, job_quote: "1 year of experience", relevant_entries: [1] },
      education: { asked: true, level: "bachelor", students_accepted: true, job_quote: "A Bachelor degree", fitting_entries: [1] },
    });
    // required 50, experience 15, projects 0, education 10, preferred 0
    expect(score(ai)).toMatchObject({ raw: 75, applicable: 100, score: 75, excluded: [] });
  });
  it("an AI that claims everything without proof gets 0", () => {
    const fake = { quote: "Expert in everything", project_quote: "Built everything with this" };
    expect(score(mockCompare([req("Docker", fake), req("Git", { ...fake })])).score).toBe(0);
  });
  it("ignores requirements that are not in the job text, and counts each skill once", () => {
    const ai = mockCompare([req("React"), req("ReactJS", { job_quote: "React", kind: "preferred" }), req("Kubernetes")]);
    expect(score(ai).requirements.map((r) => r.name)).toEqual(["React"]);
  });
  it("gives no score when the job has no clear required skills", () => {
    expect(scoreMatch(mockCompare([]), CV_TEXT, JOB, mockDetails())).toBeNull();
    expect(scoreMatch(mockCompare([req("AWS", { kind: "preferred" })]), CV_TEXT, JOB, mockDetails())).toBeNull();
  });
});

it("keepProven removes skills and lines that the AI invented", () => {
  const details = mockDetails({ skills: ["React", "Docker"], projects: [{ title: "Budget App", text: `${PROJECT_LINE}\nWon a national prize.` }] });
  const clean = keepProven(details, CV_TEXT);
  expect(clean.skills).toEqual(["React"]);
  expect(clean.projects[0].text).toBe(PROJECT_LINE);
});
