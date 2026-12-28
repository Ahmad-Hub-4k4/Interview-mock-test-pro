-- CareerPulse initial schema.
-- Run this once in Supabase: Dashboard > SQL Editor > paste > Run.
-- Every table has Row Level Security: a user can only see their own rows.

-- ========== PROFILES ==========
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  university text,
  target_role text,
  feedback_language text not null default 'en' check (feedback_language in ('en', 'roman_urdu')),
  plan text not null default 'free' check (plan in ('free', 'pro')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "profiles: update own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Users may edit their details but NOT their plan (plan is changed by the admin only).
revoke update on public.profiles from authenticated, anon;
grant update (full_name, university, target_role, feedback_language) on public.profiles to authenticated;

-- Create a profile row automatically when someone signs up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ========== CV DOCUMENTS ==========
create table public.cv_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  file_path text not null,        -- path inside the private "cvs" storage bucket
  file_name text not null,
  extracted_text text not null,
  created_at timestamptz not null default now()
);

-- ========== MATCH RESULTS ==========
create table public.match_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cv_id uuid references public.cv_documents (id) on delete set null,
  job_title text,
  company text,
  job_description text not null,
  score int not null check (score between 0 and 100),
  result jsonb not null,           -- skills lists, summary, tips (see lib/schemas.ts)
  created_at timestamptz not null default now()
);

-- ========== INTERVIEWS ==========
create table public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  match_id uuid references public.match_results (id) on delete set null,
  role text not null,
  difficulty text not null,
  interview_type text not null,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  overall_score int check (overall_score between 0 and 100),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.interview_sessions (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position int not null check (position between 1 and 10),
  question text not null,
  skills_tested text[] not null default '{}',
  hint text,
  answer text,
  evaluation jsonb,                -- rubric scores + feedback (see lib/schemas.ts)
  score int check (score between 0 and 100),
  answered_at timestamptz,
  unique (session_id, position)
);

-- ========== APPLICATIONS ==========
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  match_id uuid references public.match_results (id) on delete set null,
  company text not null,
  role text not null,
  job_link text,
  status text not null default 'saved' check (status in ('saved', 'applied', 'interview', 'offer', 'rejected')),
  deadline date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ========== AI USAGE (for plan limits and rate limiting) ==========
create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('cv_match', 'interview_start', 'interview_eval')),
  created_at timestamptz not null default now()
);

-- ========== RLS: "own rows only" for every data table ==========
alter table public.cv_documents enable row level security;
alter table public.match_results enable row level security;
alter table public.interview_sessions enable row level security;
alter table public.interview_questions enable row level security;
alter table public.applications enable row level security;
alter table public.ai_usage enable row level security;

create policy "cv: own rows" on public.cv_documents for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "match: own rows" on public.match_results for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "sessions: own rows" on public.interview_sessions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "questions: own rows" on public.interview_questions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "applications: own rows" on public.applications for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Usage rows: users can read and add their own, but cannot delete or edit them
-- (otherwise they could reset their limits).
create policy "usage: read own" on public.ai_usage for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "usage: insert own" on public.ai_usage for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- ========== INDEXES (all lists are "my rows, newest first") ==========
create index on public.cv_documents (user_id, created_at desc);
create index on public.match_results (user_id, created_at desc);
create index on public.interview_sessions (user_id, created_at desc);
create index on public.interview_questions (session_id, position);
create index on public.applications (user_id, created_at desc);
create index on public.ai_usage (user_id, kind, created_at desc);

-- ========== STORAGE: private bucket for CV files ==========
-- Files are stored as "<user_id>/<random>.pdf" so the folder name is the owner.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cvs', 'cvs', false, 5242880,
  array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
);

create policy "cvs: read own files" on storage.objects for select to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "cvs: upload own files" on storage.objects for insert to authenticated
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "cvs: delete own files" on storage.objects for delete to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = (select auth.uid())::text);
