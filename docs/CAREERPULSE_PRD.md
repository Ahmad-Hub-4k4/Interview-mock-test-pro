# CareerPulse MVP: Product Requirements

Status: **Draft v1**, 2026-12-21. Not validated with real users yet.

## 1. Product in one line

CareerPulse is a Pakistan-focused, AI-powered job-readiness web app. A student or job seeker uploads a CV, pastes a job description, sees the gap, practises a targeted mock interview, and tracks applications in one place.

## 2. Verified facts vs assumptions

### Verified (checked in the repo or in documentation)
- The existing app (`app.py`) generates one interview question and evaluates one answer with Gemini. Nothing is stored. (See `EXISTING_PROJECT_AUDIT.md`.)
- Supabase provides Auth (email + Google), Postgres with Row Level Security, and private Storage buckets.
- Gemini supports JSON output (`responseMimeType: application/json` + a JSON schema).

### Assumptions (NOT validated, must be tested with real users)
- A1. Pakistani university students and fresh graduates struggle to tailor CVs to specific job descriptions.
- A2. They will practise text-based mock interviews if the questions come from their own skill gaps.
- A3. Students will pay a small monthly fee (placeholder: **PKR 499/month**) for higher limits.
- A4. English UI is fine for the target users; Roman Urdu feedback is a nice extra.
- A5. Gemini free/low tiers are cheap enough for the free plan limits below.

No market size, user numbers or revenue figures are claimed in this document.

## 3. Target users

| Persona | Situation | Main need |
|---|---|---|
| **Student** (final year, BS) | Applying for internships | "Is my CV good enough for this internship? What will they ask?" |
| **Fresh graduate** (0-1 yr) | Applying for first jobs | "Why am I not getting calls? Which skills am I missing?" |
| **Job seeker** (1-5 yrs) | Switching jobs | "Track my applications and prepare for each interview." |

## 4. MVP scope (only these 4 modules)

1. **CV vs Job Match**
2. **AI Mock Interview**
3. **Job Application Tracker**
4. **Career Progress Dashboard**

Plus: email/Google login, profile, free vs paid limits, delete-my-data.

**Not in MVP:** job finder or scraping, scholarships, salary data, chatbot, Android app, portfolio builder, voice interviews, payments integration, live interview "copilot" (never).

## 5. User journeys

### J1. Sign up and set profile (all personas)
1. Landing page, click **Get started**.
2. Sign up with email + password or Google.
3. Profile page: name, university (optional), target role, feedback language (English / Roman Urdu).
4. Land on Dashboard with an empty state: "Start with a CV match".

### J2. CV vs Job Match (core journey)
1. Go to **CV Match**, upload CV (PDF or DOCX, max 4 MB) **or** reuse a CV uploaded before.
2. Paste job description, add job title and company (optional).
3. Click **Analyze**. Loading state shows.
4. Result page: match score (0-100), matched skills, missing skills, nice-to-have gaps, 3-6 CV improvement tips, short summary.
5. Next actions: **Practise interview for this job** (J3) or **Save to tracker** (J4).

### J3. AI Mock Interview
1. Start from a match result (questions focus on missing skills) **or** from **Interview > New** (choose role, difficulty, type).
2. App generates 5 questions at once.
3. User answers one question at a time. After each answer: rubric scores, strengths, improvements, better sample answer.
4. After question 5: final report with overall score (0-100), per-question scores, top strengths and top improvements.
5. Session is saved and visible in history and on the dashboard.

### J4. Job Application Tracker
1. **Tracker > Add**: company, role, job link, status, deadline, notes.
2. Status values: saved, applied, interview, offer, rejected.
3. User changes status from the list, edits or deletes an entry.
4. Applications can be linked to a match result.

### J5. Career Progress Dashboard
1. Shows: latest and best match score, match score history, interview score trend, application counts per status, upcoming deadlines (next 14 days).
2. Shows up to 3 **next suggested actions** (rule-based, e.g. "Your last match missed SQL: practise an interview", "2 deadlines this week").

### J6. Delete my data
1. Profile > **Delete all my data**, confirm by typing DELETE.
2. All CVs (files + rows), matches, interviews and applications are removed.

## 6. Feature specs

### 6.1 CV vs Job Match
- Input: CV file (PDF/DOCX, ≤ 4 MB, text extracted on the server) + job description (100-15,000 characters).
- AI output (JSON, validated): `cv_skills`, `required_skills`, `nice_to_have_skills`, `matched_skills`, `missing_skills`, `summary`, `cv_tips[]`.
- Score is **computed in code** from the skill lists (see Architecture §5), not trusted from the model.
- Scanned image-only PDFs: show "We couldn't read text from this PDF. Upload a text PDF or DOCX."

### 6.2 AI Mock Interview
- 5 questions per session. Each has `question`, `skills_tested[]`, `hint`.
- Types: Technical, HR, Mixed. Difficulty: Beginner, Intermediate, Advanced.
- Each answer: 20-5,000 characters. Evaluated with the 5-criteria rubric (Architecture §4).
- Feedback in English or Roman Urdu (profile setting).

### 6.3 Application Tracker
- Fields: company (required), role (required), job_link (optional URL), status, deadline (optional date), notes (≤ 2,000 chars).
- Manual entry only.

### 6.4 Dashboard
- Read-only summary of the user's own data. No AI call.

## 7. Free vs paid entitlements

Payments are **not built in the MVP**. The `plan` column exists so limits work; upgrade is done manually by the admin in Supabase for early testers.

| Feature | Free | Pro (placeholder PKR 499/month, assumption A3) |
|---|---|---|
| CV matches per month | 3 | 30 |
| Mock interviews per month (5 Qs each) | 2 | 20 |
| Tracked applications | 20 | Unlimited |
| Dashboard, history, delete data | Yes | Yes |
| Roman Urdu feedback | Yes | Yes |

Burst limit for everyone: **10 starts and 20 answers per 10 minutes** per user (protects the Gemini bill).

## 8. Success metrics (to measure after launch, no targets claimed yet)

- Activation: % of sign-ups who complete one CV match.
- Core loop: % of matches followed by a mock interview.
- Retention: % of users active again within 14 days.
- Quality: % of AI feedback rated "useful" (thumbs up/down, post-MVP).
- Willingness to pay: number of testers who ask for Pro after hitting limits.

## 9. Validation plan before spending on marketing

Test with ~20 real students (university friends, LinkedIn). Watch them use J2 and J3. Write down where they get stuck. Only then decide on pricing and new features.
