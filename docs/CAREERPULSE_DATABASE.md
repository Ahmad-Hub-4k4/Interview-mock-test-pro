# CareerPulse Database (Supabase Postgres)

The real SQL is in [`web/supabase/migrations/`](../web/supabase/migrations). Run each file once, in order. This page explains it.

## Tables

```
auth.users (Supabase)
  ├── profiles            1:1   name, university, target role, feedback language, plan
  ├── cv_documents        1:n   uploaded CV file path + extracted text
  ├── match_results       1:n   CV vs job result (score + JSON details) ──┐
  ├── interview_sessions  1:n   one 5-question interview  ◄── match_id ──┤
  │     └── interview_questions 1:n  question, answer, rubric evaluation │
  ├── applications        1:n   tracked jobs              ◄── match_id ──┘
  └── ai_usage            1:n   attempts and successful AI calls (limits)
```

| Table | Key columns | Notes |
|---|---|---|
| `profiles` | `id` (= user id), `full_name`, `university`, `target_role`, `feedback_language` (`en` / `roman_urdu`), `plan` (`free` / `pro`) | Created by a trigger on sign-up. Users cannot change `plan` (column-level grant). |
| `cv_documents` | `file_path`, `file_name`, `extracted_text` | File lives in the private `cvs` bucket at `<user_id>/<uuid>.<ext>`. |
| `match_results` | `cv_id`, `job_title`, `company`, `job_description`, `score` 0-100, `result` jsonb | `result` follows `MatchResult` in `lib/schemas.ts`. |
| `interview_sessions` | `match_id` (optional), `role`, `difficulty`, `interview_type`, `status`, `overall_score` | `overall_score` = average of answered question scores. |
| `interview_questions` | `session_id`, `position` 1-10, `question`, `skills_tested[]`, `hint`, `answer`, `evaluation` jsonb, `score` 0-100 | Unique `(session_id, position)`. |
| `applications` | `company`, `role`, `job_link`, `status`, `deadline`, `notes`, `match_id` | Status: saved, applied, interview, offer, rejected. |
| `ai_usage` | `kind`, `created_at` | `cv_match` and `interview_start` count towards the monthly limit and are added after success. `start_attempt` and `answer_attempt` count towards the 10-minute limits. `interview_eval` is only in old rows. |

Every table has `user_id default auth.uid()`, so the server never has to trust a user id sent from the browser.

Links between tables use `(id, user_id)` together, so a row can only link to a row of the same user (`0002`).

## Grants and Row Level Security (RLS)

Postgres checks two things. A **grant** says whether a role may use a table at all. **RLS** then decides which rows. `0002` gives logged-in users only the access the app needs, and visitors none.

RLS is **on for every table**. The rule is the same everywhere:

```sql
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)
```

Meaning: you can only read, insert, update or delete rows where `user_id` is your own id. Even if someone edits the browser code, Postgres refuses other users' rows.

Exceptions:
- `profiles`: read + update own row only. No insert (the trigger does it) and no delete (it is removed with the user).
- `profiles.plan`: not in the update grant, so users cannot upgrade themselves.
- `ai_usage`: read + insert only. No update/delete policy, so users cannot reset their limits.

`(select auth.uid())` is wrapped in `select` so Postgres runs it once per query, not once per row (Supabase performance advice).

## Storage

- Bucket `cvs`, **private**, 5 MB limit, only PDF and DOCX MIME types.
- Policies allow read/upload/delete only when the first folder of the path equals the user's id.
- The app never makes CV files public. If a file must be shown later, use a short-lived signed URL.

## Deleting data

"Delete all my data" (profile page) removes the user's storage files and rows in `cv_documents`, `match_results`, `interview_sessions` (questions cascade) and `applications`. `ai_usage` rows stay so limits cannot be reset by deleting. Deleting the whole account (the `auth.users` row) cascades everything; in the MVP the admin does that from the Supabase dashboard on request.

## Admin tasks (SQL editor)

```sql
-- Upgrade a tester to Pro
update public.profiles set plan = 'pro' where id = '<user-uuid>';
```
