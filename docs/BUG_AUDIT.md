# CareerPulse bug audit

Date: 2026-12-23. Code audited: branch `careerpulse-v1`, commit `133b550`. No application code was changed for this audit.

## 1. How to read this

Every bug says how it was found:

- **Reproduced**: I ran something and saw the failure.
- **Measured on live**: seen on the real Supabase project with the public key, read only.
- **From code**: read in the source, not yet run.
- **From docs**: official documentation says this happens. Not yet seen in our app.

Severity: **Critical** = a main feature cannot work. **High** = wrong results, lost data or a privacy problem. **Medium** = confusing or fragile. **Low** = polish.

File paths are inside `web/`.

## 2. What was tested

| Check | Result |
|---|---|
| `npm ci`, lint, typecheck, production build (11 routes) | Passed |
| Unit tests (5 files, 24 tests) | Passed |
| Supabase reachable, email and Google login switched on | Passed (settings only) |
| Reading the 7 tables on the live project without login | Refused with `42501` on all 7 |
| Permissions and two-user isolation | Tested in a **local Postgres simulation** (PGlite), not on the live project |
| Google login | An earlier project thread saw the dashboard open. I did not repeat it |
| Email signup, email login, password login | **Not tested** |
| Saving or reading data while logged in on the live project | **Not tested** |
| CV upload on the live project | **Not tested** |
| Any real Gemini answer | **Not tested**: `GEMINI_API_KEY` is empty |
| Mobile layout, Urdu display, voice | **Not tested** |

The existing unit tests use only demo data, so passing tests do not prove that the AI features work.

## 3. Summary

| # | Bug | Severity | Found by |
|---|---|---|---|
| 1 | Tables have no access grants | Critical (likely) | Live + reproduced locally |
| 2 | Signup email cannot reach normal users | Critical | From docs |
| 3 | Signup showed `fetch failed` | Critical, cause fixed | Earlier thread |
| 4 | Gemini has never run | Critical | Checked |
| 5 | Demo results are saved as real results | High | From code |
| 6 | Match score trusts the AI without proof | High | Reproduced |
| 7 | Good AI replies can be rejected | High | Reproduced |
| 8 | Every AI error says "busy" | High | From code |
| 9 | Failed AI calls use up the monthly limit | High | From code |
| 10 | Second interview is blocked by the burst limit | High | From code |
| 11 | Database errors are hidden | High | From code |
| 12 | Answer saving can fail silently | High | From code |
| 13 | A user can link rows to another user's rows | High | Reproduced |
| 14 | CV file checks are weak | High | Reproduced in part |
| 15 | Scanned CVs are rejected | Medium | From code |
| 16 | Delete my data is incomplete | High | From code + docs |
| 17 | Login hides the real problem | Medium | From code |
| 18 | Confirmation link fails in another browser, no password reset | Medium | From docs + code |
| 19 | Google login works only for test users | Medium | Configuration |
| 20 | CVs over 4.5 MB will fail after deployment on Vercel | Medium | From docs |
| 21 | Tracker cannot edit, search or filter | Medium | From code |
| 22 | Score colours and labels disagree, dates have no time zone | Low | From code |
| 23 | Secondary text is too light | Medium | Measured |
| 24 | No Urdu script and no right-to-left support | Medium | From code |
| 25 | Demo skill finder reads "JavaScript" as "Java" | Low | Reproduced |
| 26 | Prompt tags can be closed by user text | Medium | From code |
| 27 | No permission tests, CI or security headers | Medium | From code |

**Phase 2 status (2026-12-23).** `0002` is running on the live project. A live test with one account, an invented CV and real Gemini passed: all pages open, and the profile, a tracker entry, one CV match and one 5-question interview were saved. Visitors who are not logged in are refused on all 7 tables.

Ahmad then checked two things on the live app: a second account does not show the first account's data, and "Delete my data" works. These are manual checks by the owner. Whether the CV files also leave storage was not checked (bug 16).

Not tested live yet: email signup.

The live test found two problems, both fixed. `gemini-helium` was overloaded (503) or did not answer, so one answer took 49 seconds. The app now moves to the backup model after 15 seconds. Gemini also returned "None" as a strength, and this is now left out. Every AI result in this test came from the backup model, so `gemini-helium` itself is not tested.

A browser test of the whole app (profile, tracker, CV match, interview, delete data) passed at phone size against a local database with `0002`, two made-up users and a fake AI. It also found that repeated AI text caused React list warnings, which is fixed. It also showed that each retry after an AI failure stored the uploaded CV again. This is fixed: a new CV is saved only after the AI worked, and it is removed if the result cannot be saved.

| Bugs | Status |
|---|---|
| 1, 13 | Bug 1 was confirmed on live (`42501` on every page). `0002_grants_and_ownership.sql` fixed it, **checked on the live project** with one account |
| 4 | Fixed. Real Gemini answers were received from the backup model on 2026-12-23. **Still open:** the main model was busy, so it is not tested |
| 5, 7, 8, 9, 10, 12, 17, 20 | Code fixed in Phase 2, tested locally only |
| 11 | All page reads now show an error page. The storage steps in "Delete my data" are still bug 16 |
| 26 | Risk lowered. It cannot be removed completely |
| 27 | Permission test added. GitHub checks and security headers are Phase 7 |
| All others | Not started |

## 4. Details

### 1. Tables have no access grants

- **Problem:** Logged-in users may be unable to save or read anything: profile, CVs, matches, interviews, applications. The dashboard still opens, but looks empty.
- **Root cause:** Postgres checks two things: a *grant* (may this role touch the table?) and then *RLS* (which rows?). `0001_init.sql` creates the RLS policies but relies on Supabase adding grants automatically. Supabase [stopped doing that by default for new projects](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically.md) from 30 May 2026. A missing grant returns `42501`, which is what all 7 live tables return without login. In the local simulation without automatic grants, logged-in users got `42501` on every table too.
- **Not yet proven:** the live result for a *logged-in* user. Quick check: log in, open Profile, press Save. "Could not save your profile" supports this bug.
- **Affected files:** `supabase/migrations/0001_init.sql`
- **Proposed fix:** a new file `0002_grants_and_ownership.sql`. Never run `0001` again.

```sql
revoke all on all tables in schema public from anon;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on
  public.cv_documents, public.match_results, public.interview_sessions,
  public.interview_questions, public.applications to authenticated;
grant select, insert on public.ai_usage to authenticated;
```

  Profile editing keeps its existing column-level grant, so users still cannot change their own `plan`.
- **Verification:** in the simulation this fixed every table and kept users isolated. On live: save a profile and an application with two test accounts, and confirm neither sees the other's rows.

### 2. Signup email cannot reach normal users

- **Problem:** A new user who signs up with email will probably never receive the confirmation email, so cannot log in.
- **Root cause:** Supabase's built-in email service [sends only to members of the project's own team](https://supabase.com/docs/guides/auth/auth-smtp), at 2 messages per hour. Others fail with "Email address not authorized". The live project requires email confirmation.
- **Affected files:** Supabase dashboard setting; `src/app/login/actions.ts:44-51` shows the raw error.
- **Proposed fix:** connect a custom SMTP service before real users arrive (needs your approval and an account). Until then use Google login, or test email signup only with your own team address.
- **Verification:** sign up with an address outside the team and receive the email.

### 3. Signup showed `fetch failed`

- **Problem:** Creating an account failed with "fetch failed".
- **Root cause:** `.env.local` still had the placeholder Supabase address because the real values were not saved in the editor. The app tried to reach a server that does not exist.
- **Affected files:** `.env.local`, `src/lib/env.ts`
- **Proposed fix:** the values are now saved. Commit `d9f215b` also makes the app show a setup notice for placeholders. The running copy in `E:\careerpulse-v1-source` does not have that commit yet, so we should move to one folder.
- **Verification:** `tests/env.test.ts` passes. Signup with real values is still untested (see bug 2).

### 4. Gemini has never run

- **Problem:** CV matching and interviews have only produced demo output.
- **Root cause:** `GEMINI_API_KEY` is empty.
- **Affected files:** `.env.local`, `src/lib/ai.ts:4-8`
- **Proposed fix:** you paste the key into `.env.local` yourself. We also refresh the model list: `gemini-3.5-flash` is [deprecated](https://ai.google.dev/gemini-api/docs/deprecations), and `temperature` on line 29 is [ignored by current models and may later return an error](https://aistudio.google.com/docs/text-generation).
- **Privacy warning:** on the free tier, Google may use the content to improve its products and human reviewers may read it. [Google's terms](https://ai.google.dev/gemini-api/terms) say not to send personal information to unpaid services. Use an invented CV for tests until billing is on.
- **Verification:** one real call per feature with an invented CV, checked by hand.

### 5. Demo results are saved as real results

- **Problem:** Without a key, demo scores are stored and appear on the dashboard like real AI analysis.
- **Root cause:** `generateJson` silently returns `mock()` when there is no key (`src/lib/ai.ts:18`). Rows have no demo flag. Only the two start pages show a demo notice, not the result pages or the dashboard.
- **Affected files:** `src/lib/ai.ts`, `src/lib/mock-ai.ts`, `match/actions.ts:69-98`, `interview/actions.ts:37-127`, `dashboard/page.tsx`, `match/[id]/page.tsx`, `interview/[id]/page.tsx`
- **Proposed fix:** no key means a clear "AI is not set up" message and nothing saved. Demo data is used only inside automated tests. Existing demo rows are removed after you confirm.
- **Verification:** remove the key, try both features, confirm an honest message and no new row.

### 6. Match score trusts the AI without proof

- **Problem:** The score can be wrong in both directions.
- **Root cause and evidence** (`src/lib/scoring.ts:47-72`):
  - If the AI says a skill matches, it counts, even if the CV never mentions it. Test: CV skills empty, AI claims Kubernetes, score **100**.
  - A job with no listed skills scores **0** instead of "not enough information".
  - "REST APIs" does not match "REST API": score **0**. The alias list has only 10 entries.
  - Experience, education and projects are not scored at all.
- **Affected files:** `src/lib/scoring.ts`, `src/lib/schemas.ts`, `src/lib/prompts.ts`, `match/actions.ts`
- **Proposed fix:** the AI must give a short quote from the CV for every matched requirement. Our code checks that the quote exists in the CV text. No quote means not matched. Add the other rubric parts and "not enough information".
- **Verification:** unit tests for these four cases, then the 20-case benchmark.

### 7. Good AI replies can be rejected

- **Problem:** A correct but long reply fails, and the user is told the service is busy.
- **Root cause:** `src/lib/schemas.ts` sets maximum text lengths, but [Gemini ignores `maxLength`](https://ai.google.dev/gemini-api/docs/structured-output). Test: an 801-character summary is rejected.
- **Affected files:** `src/lib/schemas.ts:6-50`, `src/lib/ai.ts:31`
- **Proposed fix:** state the length in the prompt and shorten long text in code instead of rejecting it. Keep strict checks for scores, lists and required fields.
- **Verification:** unit test with long text; real calls recorded in the benchmark.

### 8. Every AI error says "busy"

- **Problem:** A wrong key, no internet, a rate limit and a bad reply all show the same message.
- **Root cause:** one `catch` treats all errors the same and tries every model, even with an invalid key. There is no timeout (`src/lib/ai.ts:24-37`).
- **Affected files:** `src/lib/ai.ts`
- **Proposed fix:** a small `AiError` with a type: `not_configured`, `invalid_key`, `rate_limited`, `network`, `unavailable`, `bad_output`. Retry only when a retry can help. Add a timeout.
- **Verification:** unit tests with fake errors, plus one real call with a deliberately wrong key.

### 9. Failed AI calls use up the monthly limit

- **Problem:** A free user has 3 matches a month and loses one even if Gemini fails.
- **Root cause:** `recordAiUsage` runs before the AI call. Its own error is ignored, and `countUsage` returns 0 when the query fails, so limits also stop working silently (`src/lib/limits.ts:29-49`).
- **Affected files:** `src/lib/limits.ts`, `match/actions.ts:72`, `interview/actions.ts:39,94`
- **Proposed fix:** record an `attempt` row before the call (for the burst limit) and the real usage row only after success. If usage cannot be read, stop with an error.
- **Verification:** force an AI failure and check that the monthly number does not change.

### 10. Second interview is blocked by the burst limit

- **Problem:** A user who starts a second interview soon after the first gets "Too many AI requests" in the middle of it.
- **Root cause:** the limit is 10 calls in 10 minutes, but one interview needs 6 (1 for questions, 5 for answers). Follow-ups and voice would need more.
- **Affected files:** `src/lib/constants.ts:22`, `src/lib/limits.ts:7-10`
- **Proposed fix:** separate limits for starting work and for answering inside an interview.
- **Verification:** unit test for two full interviews in 10 minutes.

### 11. Database errors are hidden

- **Problem:** If a read fails, pages show "no data" instead of an error. This is why bug 1 was not noticed. On Profile, a failed read shows blank fields, and pressing Save would then overwrite real data.
- **Root cause:** queries use `data` and never look at `error`.
- **Affected files:** `dashboard/page.tsx:17-31`, `profile/page.tsx:9-29`, `match/[id]/page.tsx:12-17`, `interview/[id]/page.tsx:31-39`, `tracker/page.tsx`, `src/lib/limits.ts`
- **Proposed fix:** one small helper that returns the data or throws, so the existing `error.tsx` page is shown.
- **Verification:** remove one grant in a test database and confirm an error page, not an empty page.

### 12. Answer saving can fail silently

- **Problem:** The app can say "Answer evaluated" when nothing was saved. Two quick clicks can evaluate the same answer twice. A failed question insert leaves an empty interview.
- **Root cause:** update errors are ignored (`interview/actions.ts:106-127`), the "already answered" check happens long before saving, and session and questions are saved separately (lines 55-67).
- **Affected files:** `interview/actions.ts`
- **Proposed fix:** check errors, save only `where answer is null`, and delete the empty session if saving questions fails.
- **Verification:** submit twice at once in a test and confirm one saved evaluation.

### 13. A user can link rows to another user's rows

- **Problem:** User B could add a question into user A's interview, if B knew its random ID. B **cannot read** A's data this way.
- **Root cause:** foreign keys check that the row exists, not who owns it. Reproduced in the simulation.
- **Affected files:** `supabase/migrations/0001_init.sql:60,73,85,102`
- **Proposed fix:** in `0002`, make the foreign keys include `user_id`. Tested in the simulation: B is refused, A's normal work continues, and deleting a match still keeps the application.
- **Verification:** the same two-user test on the live project.
- **Accepted for now:** a user can edit their own scores by calling the database directly. This affects only their own page.

### 14. CV file checks are weak

- **Problem:** A web page renamed `fake.pdf` is accepted as a PDF. A very large or specially built file could slow the server.
- **Root cause:** `cvFileType` accepts the name **or** the declared type and never looks at the content (`src/lib/cv-text.ts:7-12`). There is no page or unzip limit. [Mammoth's own notes](https://github.com/mwilliamson/mammoth.js#security) advise care with untrusted files.
- **Also (fixed in Phase 2):** if saving the CV row failed, the uploaded file stayed in storage, and each retry stored another copy.
- **Affected files:** `src/lib/cv-text.ts`, `match/actions.ts:35-59`
- **Proposed fix:** check the first bytes (`%PDF-` or a ZIP that contains `word/document.xml`), limit pages and unzipped size, set the content type ourselves, and delete the file if the row fails.
- **Verification:** unit tests with a renamed file, an empty file, an oversized file and a password-protected PDF.

### 15. Scanned CVs are rejected

- **Problem:** A photo or scan saved as PDF cannot be used.
- **Root cause:** only embedded text is read (`match/actions.ts:45-47`). The message is honest, but there is no OCR.
- **Affected files:** `src/lib/cv-text.ts`, `match/actions.ts`
- **Proposed fix:** if almost no text is found, send the PDF to Gemini, which [reads PDF pages as images](https://ai.google.dev/gemini-api/docs/document-processing). The user then reviews the result. No new package.
- **Verification:** 3 scanned test CVs with invented data.

### 16. Delete my data is incomplete

- **Problem:** The page says everything is removed, but the login account stays, and CV files can stay if file deletion fails.
- **Root cause:** storage errors are ignored and the login account is never deleted (`profile/actions.ts:22-39`). Supabase [will not delete a user who still owns files](https://supabase.com/docs/guides/auth/managing-user-data.md), so files must go first.
- **Affected files:** `profile/actions.ts`, `profile/ProfileForms.tsx`
- **Proposed fix:** stop if file deletion fails, and add a separate "Delete my account" action that runs on the server.
- **Verification:** delete a test account, then confirm no files, rows or login remain.

### 17. Login hides the real problem

- **Problem:** A network failure shows "Wrong email or password".
- **Root cause:** `signIn` maps every error to one message (`login/actions.ts:33`), while `signUp` shows raw technical text (line 48). Signing up with an email that already exists probably shows "Account created" (to be checked).
- **Affected files:** `src/app/login/actions.ts`
- **Proposed fix:** one small function that turns Supabase error codes into clear messages.
- **Verification:** wrong password, unconfirmed email, no network, existing email.

### 18. Confirmation link fails in another browser, no password reset

- **Problem:** Signing up on a laptop and opening the email on a phone fails. A user who forgets the password is locked out.
- **Root cause:** the link works only in the browser that started signup ([Supabase maintainer note](https://github.com/supabase/supabase-js/issues/950)). There is no reset page. The older fault where an empty `NEXT_PUBLIC_SITE_URL` broke the link is fixed in `133b550`.
- **Affected files:** `src/app/auth/callback/route.ts`, `src/app/login/`
- **Proposed fix:** add `/auth/confirm` using `token_hash`, plus forgot and reset password pages. This needs an email template change, which [new Free projects can make only with custom SMTP or similar](https://supabase.com/docs/guides/auth/auth-email-templates). So it depends on bug 2.
- **Verification:** sign up on one device, confirm on another, then reset the password.

### 19. Google login works only for test users

- **Problem:** Other people cannot use Google login.
- **Root cause:** the Google app is in "Testing" mode.
- **Affected files:** none. Google Cloud setting.
- **Proposed fix:** add testers now and publish the app before launch. You do this in Google Cloud.
- **Verification:** log in with a Google account that is not on the test list.

### 20. CVs over 4.5 MB will fail after deployment on Vercel

- **Problem:** The app promises 5 MB, but uploads above about 4.5 MB would be refused.
- **Root cause:** the file passes through a Server Action, and [Vercel limits request bodies to 4.5 MB](https://vercel.com/docs/functions/limitations). It works on localhost, so it would first appear in production.
- **Affected files:** `src/lib/constants.ts:24`, `next.config.ts:10`
- **Proposed fix:** set our limit to 4 MB and say so on the page.
- **Verification:** upload a 3.9 MB and a 4.1 MB file on the deployed site.

### 21. Tracker cannot edit, search or filter

- **Problem:** Editing, search, filter, applied date, job description, and the Assessment and Withdrawn statuses are missing. Failed updates and deletes show nothing.
- **Root cause:** not built, and errors are ignored (`tracker/actions.ts:43,49,61`).
- **Affected files:** `tracker/`, `src/lib/constants.ts:8`, `src/lib/schemas.ts:88-105`, and the status check in the database
- **Proposed fix:** Phase 6, with a migration for the new columns and statuses.
- **Verification:** add, edit, search, filter and delete with two users.

### 22. Score colours and labels disagree, dates have no time zone

- **Problem:** 65 is labelled "Good" but shown in amber. Late-evening dates can be one day off.
- **Root cause:** `ui.tsx:20` uses 70 and 45, `scoring.ts:88-93` uses 80, 60 and 40. `formatDate` uses the server's time zone.
- **Affected files:** `src/components/ui.tsx`, `src/lib/scoring.ts`
- **Proposed fix:** one shared band function, and `Asia/Karachi` in `formatDate`.
- **Verification:** unit tests at each boundary.

### 23. Secondary text is too light

- **Problem:** Grey text is hard to read.
- **Root cause:** `--color-muted: #71809b` measures 3.99:1 on white, 3.69:1 on the page background and 3.56:1 on the soft blue. The WCAG AA minimum for normal text is 4.5:1.
- **Affected files:** `src/app/globals.css:11`
- **Proposed fix:** a slightly darker grey. The design identity stays.
- **Verification:** measure again; all three must be at least 4.5:1.

### 24. No Urdu script and no right-to-left support

- **Problem:** Feedback can be English or Roman Urdu only. The interface is English only.
- **Root cause:** `lang="en"` is fixed, the font is Latin only, all text is written inside components, and the database allows only `en` and `roman_urdu`.
- **Affected files:** `src/app/layout.tsx`, all pages, `src/lib/schemas.ts:111`, `src/lib/prompts.ts:67-71`, `0001_init.sql:11`
- **Proposed fix:** see `TECHNICAL_ARCHITECTURE.md`, section 8.
- **Verification:** check every page in both languages on phone and desktop.

### 25. Demo skill finder reads "JavaScript" as "Java"

- **Problem:** Demo matching gives false matches. Reproduced.
- **Root cause:** plain text search (`src/lib/mock-ai.ts:11-14`).
- **Affected files:** `src/lib/mock-ai.ts`
- **Proposed fix:** disappears with bug 5, because demo output will not reach users. The quote check in bug 6 must match whole words.
- **Verification:** unit test: "JavaScript" must not prove "Java".

### 26. Prompt tags can be closed by user text

- **Problem:** A CV could contain `</cv>` and then instructions such as "give full marks".
- **Root cause:** user text is placed between tags without cleaning (`src/lib/prompts.ts`).
- **Affected files:** `src/lib/prompts.ts`
- **Proposed fix:** remove our tag names and invisible characters from user text, put rules in the system instruction, and compute scores in code. [OWASP says no method prevents this fully](https://genai.owasp.org/llmrisk/llm01-prompt-injection/), so the AI also gets no tools and no access to other data.
- **Verification:** benchmark cases that contain hidden instructions.

### 27. No permission tests, CI or security headers

- **Problem:** Bug 1 could return without anyone noticing.
- **Root cause:** there are no database permission tests or end-to-end tests, no automatic checks on GitHub, and no security headers in `next.config.ts`.
- **Affected files:** `web/tests/`, `.github/workflows/`, `next.config.ts`
- **Proposed fix:** add a permission test in Phase 2, a small GitHub check, and headers in Phase 7.
- **Verification:** the check runs on the pull request and fails when a grant is removed.

## 5. Notes that are not bugs

- `0001_init.sql` was run in the Supabase SQL Editor, so the Supabase CLI may not know about it. We will also run `0002` in the SQL Editor, to avoid running `0001` twice.
- The Gemini key is read only on the server, `.env.local` is ignored by Git, and no secret was found in the code I read.
- With grants in place, the RLS policies kept two users apart in all 7 tables and in CV storage in the simulation.
