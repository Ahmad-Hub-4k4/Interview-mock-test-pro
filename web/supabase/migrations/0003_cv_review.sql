-- CareerPulse phase 3: reviewed CV details.
-- Run this once in Supabase: Dashboard > SQL Editor > paste > Run. Do NOT run 0001 or 0002 again.
-- It only adds three columns to cv_documents. No row is deleted. If any step fails, nothing is changed.

begin;

alter table public.cv_documents
  -- Education, skills, projects and experience, as corrected by the user. Empty for older CVs.
  add column parsed jsonb,
  -- When the user confirmed the details. A CV cannot be matched before this.
  add column reviewed_at timestamptz,
  -- 'text' = read directly from the file. 'scan' = read from an image by AI, so it can contain mistakes.
  add column text_source text not null default 'text',

  add constraint cv_documents_parsed_check
    check (parsed is null or jsonb_typeof(parsed) = 'object'),
  add constraint cv_documents_reviewed_check
    check (reviewed_at is null or parsed is not null),
  add constraint cv_documents_text_source_check
    check (text_source in ('text', 'scan'));

-- No new grants or policies are needed: the rules from 0001 and 0002 cover the whole table,
-- so the new columns are also visible only to the owner of the row.

commit;
