# CareerPulse product requirements

Date: 2026-12-23. Status: Phase 2 approved by Ahmad on 2026-12-23. Later phases still need approval.

This replaces the scope in `CAREERPULSE_PRD.md`, which excluded voice and chat. Design and pricing notes in the older documents still apply where they do not conflict.

## 1. Product

CareerPulse helps a job seeker follow one path:

**Choose role → Analyze CV → Prepare for interview → Track applications → Measure progress**

Navigation stays: Dashboard, CV Match, Interview, Tracker, Profile, Log out. No other modules.

**Users:** students in Pakistan, aged 18 or over. Nobody else is a target for now. Decided by Ahmad on 2026-12-23. That they need this product is an **assumption** until real users confirm it.

## 2. Rules for every feature

1. Never invent a skill, job, degree or company question.
2. Never show demo output as real analysis.
3. Always separate "found in your CV" from "AI suggestion".
4. Every score shows how it was calculated.
5. Errors say what happened and what to do next.
6. A user sees only their own data.
7. One language per screen. No random mixing.
8. Everything works on a phone.

## 3. CV Match

**Flow:** upload → review extracted details → choose role and paste job description → result.

| ID | Requirement | Done when |
|---|---|---|
| CV-1 | Accept PDF and DOCX up to 4 MB | Wrong, renamed, empty, protected and large files get a clear message |
| CV-2 | Read scanned PDFs only when normal text is missing | A scanned test CV reaches the review step |
| CV-3 | Extract contact details, education, experience, skills, projects, certifications, achievements | Missing sections stay empty and are not guessed |
| CV-4 | User can correct the details before matching | Corrections are saved and used |
| CV-5 | Compare with a pasted job description | Every matched item has a quote from the CV |
| CV-6 | Show the score and each part of it | The parts add up to the total |
| CV-7 | Show matched and missing required skills, preferred skills, and experience, education and project relevance | Each has a short reason |
| CV-8 | Show ATS readability observations | Separate from the score. Never called an official ATS score |
| CV-9 | Give 3 to 5 suggestions, most important first | Each refers to this CV and this job |

### Score rubric (my proposal, to be adjusted after the benchmark)

| Part | Weight |
|---|---|
| Required skills | 50 |
| Relevant experience | 15 |
| Relevant projects | 15 |
| Education | 10 |
| Preferred skills | 10 |

- If the job does not mention a part, that part is removed and the other weights are scaled up.
- If the job description has no usable requirements, show "Not enough information", not 0.
- Labels: 80+ Strong, 60 to 79 Good, 40 to 59 Fair, below 40 Needs work.
- The page says that this is guidance and not a hiring decision.

## 4. Interview

It behaves like an interviewer, not a tutor.

**Setup:** role, level, category, language, text or voice, and optionally a CV and a saved job match.

**Levels:** Internship/Entry, Junior, Mid, Senior.
**Categories:** Technical, HR, Behavioural, Situational, Project-based, Experience-based, Entry-level/Internship, Mixed.

**Loop:** one clear question → wait → evaluate → short feedback → one follow-up only if useful → next question.

| ID | Requirement | Done when |
|---|---|---|
| IN-1 | Questions use role, level, category, language, and the JD and CV if chosen | Project questions name a project that is in the CV |
| IN-2 | Only one question is visible | Later questions are hidden |
| IN-3 | Feedback is short: score, what was good, what was missing | About 60 words or less |
| IN-4 | At most one follow-up per question and two per interview | Limit is enforced in code |
| IN-5 | User can end at any time | Report covers answered questions only |
| IN-6 | Leaving and returning continues the interview | Nothing is lost after a refresh |
| IN-7 | Never claim that questions come from a real company | Stated in the prompt and on the page |

### Scoring

Each criterion is scored 1 to 5, and each level is described in words.

| Criterion | Technical, Project | HR, Behavioural, Situational, Experience |
|---|---|---|
| Relevance | Yes | Yes |
| Technical correctness | Yes | Only if the question is technical |
| Completeness | Yes | Yes. Uses STAR for Behavioural and Experience |
| Practical understanding | Yes | Yes |
| Clarity | Yes | Yes |
| Communication | Yes | Yes |

The AI scores each criterion and our code calculates the total. Long answers get no bonus. Accent and transcription mistakes are not scored.

### Final report

Overall score, result for each question, strong answers, weak answers, missing concepts, specific improvements and practice topics.

### Answer library

Each question is saved with a short correct sample answer, key points, common mistakes and one follow-up, all in the chosen level and language. They are shown **after** the user answers. Sample answers for personal questions are marked as examples, so users do not present invented experience as their own.

## 5. Voice interview

| ID | Requirement | Done when |
|---|---|---|
| VO-1 | Explain microphone use before asking permission | Refusal leads to text mode |
| VO-2 | Play the question and always show its text | Works with sound off |
| VO-3 | Record, stop, re-record. Maximum 3 minutes | Clear recording sign and timer |
| VO-4 | Show the transcript and let the user correct it before scoring | Only the confirmed text is scored |
| VO-5 | Handle silence, no microphone, lost connection and unsupported browser | Each has a message and a text option |
| VO-6 | User can end at any time | Report is created |
| VO-7 | Do not store audio | No audio in the database or storage |

English comes first. Urdu voice is offered only if the Phase 5 test is good enough.

## 6. Ask your own questions

- A separate area on the Interview page. It never affects interview scores.
- Free questions about interviews, the role, or how to explain something in the CV.
- Uses the chosen role. Uses the CV only if the user switches that on.
- Answers are short and in the chosen language. It says when it is unsure.
- Chats are saved so the user can continue, and can be deleted.

## 7. Roles

Search suggestions, or type any title. A custom title can be saved and used in CV Match and Interview. There is no fixed list limit. Titles are 2 to 80 characters.

## 8. English and Urdu

- Interface language: English or Urdu script, right to left.
- Interview, feedback and chat language: follows the interface by default and can be changed.
- Technical words such as "API" or "React" stay in English inside Urdu text.
- **Decision for Ahmad:** Roman Urdu feedback exists today. I recommend keeping it as a third *feedback* choice and not as an interface language.

## 9. Dashboard

Real data only: latest CV analysis, recent interviews, score trends, applications by status, preparation progress and shortcuts. If there is no data, show the next step, not zeros. A failed load shows an error. Trends are shown only when there are at least two results.

## 10. Tracker

- Add, edit and delete: company, title, job description, link, applied date, deadline, status, notes.
- Statuses: Interested, Applied, Assessment, Interview, Offer, Rejected, Withdrawn.
- Search by company or title and filter by status.
- Existing "saved" items become "Interested".

## 11. Profile

Personal details, education, experience, skills, preferred roles, language, interview preferences, saved CVs and account settings.

After reviewing a CV, the user can copy details to the profile with one button. Nothing is overwritten without asking.

## 12. Privacy and security

- Private CV storage and row-level security on every user table.
- AI calls run on the server only.
- Before the first upload, explain what is stored and that the text is sent to Google Gemini.
- Name, contact details and university name are not sent for scoring.
- Delete one CV, all data, or the whole account.
- Limits on AI use. Failed calls do not count towards the monthly limit.

## 13. Quality targets

**AI benchmark:** at least 20 CV and JD cases with invented data and hand-checked answers, plus answer-scoring cases in English and Urdu. We measure extraction, skill matching, missing skills, score consistency over repeated runs, invented facts, technical correctness and relevance. Results go into `docs/AI_QUALITY_REPORT.md`. No accuracy number is published before it is measured.

**Tests:** login, Google, permissions with two users, upload, real Gemini, roles, text and voice interviews, both languages, chat, tracker, dashboard and profile. Each is reported as Passed, Failed, Not tested, Requires external configuration, or Requires manual dashboard setup.

## 14. Not included

Payments, job scraping, automatic applications, employer accounts, video analysis, emotion detection, a mobile app and realtime voice.

## 15. Pakistani students: what this changes

[Perch](https://github.com/huzaifa-ahmed894/perch-career-copilot) is the closest local product. Its README says it offers job fit with a scam check, live voice interviews in English, Urdu and Roman Urdu, and a scorecard. **These are its own claims. I have not tested them.** We build our own design, text and questions, and copy nothing.

| Perch says it has | Our answer inside the existing pages | Phase |
|---|---|---|
| Skill-match score and gaps | Every matched skill has a quote from the CV that our code checks, and each score part is shown | 3 |
| CV upload or manual details | The student reviews and corrects what was read. University projects and internships count, because many students have no job experience | 3 |
| Scorecard and stronger answers | Short feedback after each question, one useful follow-up, and an answer library to practise from | 4 |
| Voice in English, Urdu and Roman Urdu | English voice first. Urdu only if it passes our test, because Gemini's speech models do not list Urdu | 5 |
| Not in its README | Application tracker, and progress over time that links CV gaps to interview practice | 6 |
| Not in its README | A published quality report with measured results | 3 and 4 |

"Better than Perch" is a goal, not a fact. We can say it only after comparing both with real students.

A job scam check is not planned, because it would be a new feature outside the agreed scope. Ahmad can decide later.

## 16. Decisions needed from Ahmad

| Decision | My recommendation | Needed before |
|---|---|---|
| Gemini billing | Free key with invented CVs now. Billing with a small cap before real users | Real users |
| Roman Urdu | Keep for feedback only | Phase 4 |
| Urdu voice | Decide after the 10-recording test | Phase 5 |
| Email provider | Google login for now, SMTP before launch | Launch |
| CV Match weights | Start with the table above | Phase 3 |
