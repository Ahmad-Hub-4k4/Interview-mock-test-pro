# CareerPulse technical architecture

Date: 2026-12-23. Status: Phase 2 code is written and tested locally. Its migration has **not** been run on the live project. Everything after Phase 2 is a proposal.

It extends `CAREERPULSE_ARCHITECTURE.md` and `CAREERPULSE_DATABASE.md`. Where they differ, this file wins.

## 1. Overview

```
Browser (Next.js pages, forms, microphone)
   │  Server Actions, and one route for audio
   ▼
Next.js server ── checks login ── validates input ── checks limits
   │                                   │
   ▼                                   ▼
Supabase                            lib/ai (only place that knows Gemini)
login, Postgres + RLS, CV files     text, documents, speech
```

**Kept:** Next.js, TypeScript, Tailwind, Supabase, Gemini, Zod, `unpdf`, `mammoth`, Vitest.
**No new runtime package is planned.** Planned development packages: PGlite (permission tests) and Playwright (end-to-end tests).

## 2. Code rules

- One file has one job, and is ideally under 150 lines.
- Pages show data. Actions change data. `lib/` holds the logic.
- Scores are calculated in plain functions with tests, never by the AI.
- Add a helper only when it is used twice.

## 3. Folders

```
web/src/
  app/(app)/match/          upload, [cvId]/review, [id] result
  app/(app)/interview/      setup, [id] session, chat
  app/(app)/tracker|profile|dashboard/
  app/api/transcribe/       audio in, text out (Phase 5)
  app/auth/callback/        exists
  app/auth/confirm/         email link that works on any device
  components/               ui, form, NavLinks (exist), RolePicker, Recorder
  lib/ai/client.ts          exists: one Gemini call, timeout, backup model
  lib/ai/errors.ts          exists: AiError types and messages
  lib/ai/cv.ts              extract CV, compare with job
  lib/ai/interview.ts       create questions, evaluate answer
  lib/ai/chat.ts            free questions
  lib/ai/speech.ts          transcribe, speak (Phase 5)
  lib/match-score.ts        rubric and quote check
  lib/interview-score.ts    rubric
  lib/db.ts                 exists: "return data or throw" helper
  lib/i18n/en.ts, ur.ts     interface text
  lib/roles.ts              suggestions
```

## 4. AI layer

```ts
generateJson({ system, prompt }, schema): Promise<T>   // throws AiError. Phase 3 adds a file.
```

**One call:** check key → call model with a timeout → parse JSON → validate with Zod → return.

| Error type | Retry? | User sees |
|---|---|---|
| `not_configured`, `invalid_key` | No | "AI is not set up correctly." The server log has the reason |
| `rate_limited` | No | "Too many requests right now. Try again in a few minutes." |
| `network`, `unavailable`, timeout | Once, with the backup model | "The AI service could not be reached. Please try again in a minute." |
| `bad_output` | Once, with the backup model | "The AI reply was not usable. Please try again." |

- **Models:** a main and a backup model in one constant. Start with `gemini-helium` and `gemini-3.5-flash-lite`. The benchmark decides the final choice.
- **Replaceable:** only `lib/ai/client.ts` and `speech.ts` import Google's SDK.
- **No demo output for users.** Fake replies live in the tests.
- **Logs** contain the error type and model, never CV text or answers.
- **Prompt safety:** rules go in the system instruction. User text is cleaned of our tag names and invisible characters. The model gets no tools and no database access.

## 5. CV Match

1. Check size, first bytes, page count and unzipped size.
2. Extract text with `unpdf` or `mammoth`. If a PDF has almost no text, send the file to Gemini.
3. Gemini returns structured CV data. Unknown fields stay empty.
4. The user reviews and saves it.
5. Gemini lists the job's requirements and, for each one, `met`, `partly` or `not_found`, with a CV quote and a reason. Name, contact details and university name are removed first.
6. **Our code checks each quote** against the CV text, ignoring case and spacing and matching whole words. No valid quote means `not_found`.
7. Our code calculates the score with the rubric in `PRODUCT_REQUIREMENTS.md`.
8. ATS observations come from simple checks where possible: no selectable text, missing email, missing section headings, very long CV.

Limit: a quote proves that the text exists, not that the skill is strong. The page will say "mentioned in your CV".

## 6. Interview

**Start:** one AI call creates 5 questions with key points, sample answer, common mistakes and a possible follow-up. All are saved.

**Answer:** save the answer first, then evaluate it. If the AI fails, the answer is kept and the user can press "Evaluate again".

**Evaluation input:** question, key points, sample answer, answer, level, category, language.
**Output:** a score of 1 to 5 for each criterion, good points, missing points, short feedback, and whether a follow-up is useful.

**Follow-up:** stored in the same question row. A code check limits it to one per question and two per interview.

**Report:** calculated from saved results. One optional AI call groups the practice topics.

**Chat:** separate tables. The last 10 messages are sent, with the role, and with the CV only if allowed.

## 7. Voice

```
Show and play question → record → POST /api/transcribe → editable text → same evaluation as text mode
```

- Recording uses the browser's MediaRecorder. The code picks a supported format (WebM or MP4).
- Maximum 3 minutes and 4 MB. The route checks login, size, type and limits.
- Audio stays in memory and is never written to disk or the database.
- English: `gemini-transcribe-1` and Gemini TTS, with browser speech as a backup for playback.
- Urdu: chosen after the test. If a second provider is needed, only `lib/ai/speech.ts` changes.
- States: `ready`, `asking`, `recording`, `transcribing`, `review`, `evaluating`, `error`.

## 8. Languages

- Two typed files, `en.ts` and `ur.ts`. TypeScript reports a missing translation.
- The choice is saved in a cookie and in the profile.
- `<html lang dir>` is set on the server. Layout uses logical classes (`ms-`, `me-`, `text-start`).
- User text and mixed text use `dir="auto"`, as [W3C advises](https://www.w3.org/International/questions/qa-html-dir).
- Noto Nastaliq Urdu needs taller lines, so buttons and tables are checked separately on a phone.
- I can draft the Urdu text, but you should read it before release.

## 9. Database changes

All are new files. `0001` is never edited or run again.

| File | Phase | Change |
|---|---|---|
| `0002_grants_and_ownership.sql` | 2 | Grants, remove `anon` access, foreign keys that include `user_id`, new `start_attempt` and `answer_attempt` usage kinds |
| `0003_cv_review.sql` | 3 | `cv_documents.parsed`, `reviewed_at`; `saved_roles` table |
| `0004_interview.sql` | 4 | Level, category, language and mode on sessions; answer library and follow-up columns on questions; `chat_threads` and `chat_messages`; `ur` as a language |
| `0005_tracker_profile.sql` | 6 | New statuses ("saved" becomes "interested"), `job_description`, `applied_on`; profile details |

Every new table gets grants, RLS with own-row policies, an index, and a permission test. Old match and interview results stay readable through a `version` field.

**How they run:** you paste each file into the Supabase SQL Editor, because the project is on your account. I give you the file and a check query each time. The Free plan has no automatic backups, so we export the data first once real data exists.

## 10. Security

| Risk | Control |
|---|---|
| Reading another user's data | RLS, grants, ownership keys, two-user tests |
| Leaked keys | Server only, `.env.local` ignored by Git, never logged |
| Harmful files | Type, signature, size, page and unzip checks |
| Too many AI calls | Monthly limit on success, separate burst limits on attempts |
| Prompt injection | Clean input, no tools, checked output, scores in code |
| Browser attacks | Security headers, React escaping, no raw HTML |
| Data left behind | Delete files first, then rows, then the account |

Account deletion needs a Supabase **secret key** on the server. It bypasses RLS, so it is used in one file only and always with the ID of the logged-in user.

## 11. Phase plan

The target users are students in Pakistan only. `PRODUCT_REQUIREMENTS.md`, section 15, shows what that changes in each phase.

Before each phase I will send the exact file list. After each phase I will report the test results, changed files and remaining problems. Each phase is a separate commit group that can be reviewed.

### Phase 2: login, database and Gemini
- **Changes:** bugs 1, 4, 5, 7 to 13, 17, 20, 26, and the permission test. One working folder.
- **Files:** `0002` migration, `lib/ai/*`, `lib/limits.ts`, `lib/db.ts`, `login/actions.ts`, match and interview actions, tests.
- **New dependency:** PGlite, development only.
- **Risk:** wrong SQL could block access. It was tested in a simulation, and it can be reversed.
- **You do:** paste the Gemini key, run `0002`, do a short login test.
- **Done when:** two test users can save and read only their own data, and one real Gemini call works for each feature.

### Phase 3: CV Match
- **Changes:** bugs 6, 14, 15. Extraction, review page, evidence, rubric, 20-case benchmark, custom roles.
- **Files:** `match/*`, `lib/ai/cv.ts`, `lib/match-score.ts`, `lib/cv-text.ts`, `RolePicker`, `0003`.
- **New dependency:** none.
- **Risk:** AI quality. The benchmark shows it, and we adjust before continuing.
- **You do:** run `0003`, check some benchmark answers by hand.

### Phase 4: text interview, languages in AI, chat
- **Changes:** new loop, rubric, answer library, follow-ups, report, chat, Urdu for questions and feedback, Urdu font.
- **Files:** `interview/*`, `lib/ai/interview.ts`, `lib/ai/chat.ts`, `lib/interview-score.ts`, `0004`.
- **New dependency:** none. One font.
- **Risk:** Urdu quality. You review samples before release.
- **You do:** run `0004`, review Urdu samples.

### Phase 5: voice
- **Changes:** a short Urdu test first, then English voice, then Urdu if it passes.
- **Files:** `Recorder`, `api/transcribe`, `lib/ai/speech.ts`, interview page.
- **New dependency:** none for Gemini. A second provider only with your approval.
- **Risk:** the highest of all phases: Urdu accuracy, phone browsers, cost.
- **You do:** make about 10 short recordings. Turn on Gemini billing if the free limits are too low.

### Phase 6: dashboard, tracker, profile, full bilingual interface
- **Changes:** bugs 11 (remaining pages), 21 to 24.
- **Files:** `dashboard/*`, `tracker/*`, `profile/*`, `lib/i18n/*`, all pages for text, `0005`.
- **New dependency:** none.
- **Risk:** many small text changes. Checked page by page in both languages.
- **You do:** run `0005`, read the Urdu interface text.

### Phase 7: security, tests, speed, deployment
- **Changes:** bugs 2, 16, 18, 19, 27. Account deletion, password reset, headers, CI, end-to-end tests.
- **New dependency:** Playwright, development only. An SMTP provider with your approval.
- **Risk:** depends on outside settings.
- **You do:** SMTP account, publish the Google app, Supabase secret key, Vercel project, Gemini billing.

## 12. Main risks

| Risk | Response |
|---|---|
| Real Gemini quality is unknown | Test in Phase 2, measure in Phase 3 |
| Urdu voice may not be good enough | Test before building. Text mode stays |
| Free Supabase project pauses after a week without use | Acceptable now. Decide before launch |
| Google changes models often | Model names in one place, and the benchmark can be run again |
| Large scope for one student | Small phases. You can stop after any phase with a working app |
