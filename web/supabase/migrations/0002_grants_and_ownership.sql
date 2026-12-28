-- CareerPulse phase 2: table access + ownership checks.
-- Run this once in Supabase: Dashboard > SQL Editor > paste > Run. Do NOT run 0001 again.
-- It adds, changes and deletes no rows. If any step fails, nothing is changed.

begin;

-- 1. GRANTS: which tables may be used at all. RLS from 0001 still decides which rows.
--    Start from zero, then allow only what the app needs. Logged-out visitors (anon) get nothing.
revoke all on
  public.profiles, public.cv_documents, public.match_results, public.interview_sessions,
  public.interview_questions, public.applications, public.ai_usage
from anon, authenticated;

grant select on public.profiles to authenticated;
-- Same columns as 0001: users can edit their details but not their plan.
grant update (full_name, university, target_role, feedback_language) on public.profiles to authenticated;

grant select, insert, update, delete on
  public.cv_documents, public.match_results, public.interview_sessions,
  public.interview_questions, public.applications
to authenticated;

-- No update or delete, so users cannot reset their limits.
grant select, insert on public.ai_usage to authenticated;

-- 2. OWNERSHIP: a row may only link to a row of the SAME user.
--    The foreign keys now check (id, user_id) together instead of only id.
alter table public.cv_documents add constraint cv_documents_id_user_key unique (id, user_id);
alter table public.match_results add constraint match_results_id_user_key unique (id, user_id);
alter table public.interview_sessions add constraint interview_sessions_id_user_key unique (id, user_id);

alter table public.match_results
  drop constraint match_results_cv_id_fkey,
  add constraint match_results_cv_id_fkey foreign key (cv_id, user_id)
    references public.cv_documents (id, user_id) on delete set null (cv_id);

alter table public.interview_sessions
  drop constraint interview_sessions_match_id_fkey,
  add constraint interview_sessions_match_id_fkey foreign key (match_id, user_id)
    references public.match_results (id, user_id) on delete set null (match_id);

alter table public.applications
  drop constraint applications_match_id_fkey,
  add constraint applications_match_id_fkey foreign key (match_id, user_id)
    references public.match_results (id, user_id) on delete set null (match_id);

alter table public.interview_questions
  drop constraint interview_questions_session_id_fkey,
  add constraint interview_questions_session_id_fkey foreign key (session_id, user_id)
    references public.interview_sessions (id, user_id) on delete cascade;

-- 3. AI USAGE: count attempts separately, so a failed AI call does not use up the monthly limit.
alter table public.ai_usage
  drop constraint ai_usage_kind_check,
  add constraint ai_usage_kind_check
    check (kind in ('cv_match', 'interview_start', 'interview_eval', 'start_attempt', 'answer_attempt'));

commit;
