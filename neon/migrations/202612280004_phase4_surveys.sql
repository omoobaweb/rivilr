-- Phase 4: survey drafts, immutable published versions and public responses.
create table if not exists public.surveys (
 id uuid primary key default gen_random_uuid(),
 organisation_id uuid not null references public.organisations(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade,
 title text not null check (char_length(trim(title)) between 2 and 180),
 description text not null default '' check (char_length(description) <= 2000),
 status text not null default 'draft' check (status in ('draft','published','closed')),
 draft_version_id uuid,
 published_version_id uuid,
 created_by text not null references public.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists surveys_project_updated_idx on public.surveys(project_id,updated_at desc);
create table if not exists public.survey_versions (
 id uuid primary key default gen_random_uuid(),
 survey_id uuid not null references public.surveys(id) on delete cascade,
 version_number integer not null check(version_number > 0),
 questions jsonb not null default '[]'::jsonb,
 created_by text not null references public.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 published_at timestamptz,
 unique(survey_id,version_number), unique(survey_id,id)
);
alter table public.surveys drop constraint if exists surveys_draft_version_fk;
alter table public.surveys add constraint surveys_draft_version_fk foreign key(id,draft_version_id) references public.survey_versions(survey_id,id) deferrable initially deferred;
alter table public.surveys drop constraint if exists surveys_published_version_fk;
alter table public.surveys add constraint surveys_published_version_fk foreign key(id,published_version_id) references public.survey_versions(survey_id,id) deferrable initially deferred;
create table if not exists public.survey_responses (
 id uuid primary key default gen_random_uuid(),
 organisation_id uuid not null references public.organisations(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade,
 survey_id uuid not null references public.surveys(id) on delete cascade,
 survey_version_id uuid not null,
 submission_key uuid not null,
 answers jsonb not null,
 respondent_name text not null default '',
 respondent_email text not null default '',
 source_ip_hash text not null default '',
 submitted_at timestamptz not null default now(),
 unique(survey_id,submission_key),
 foreign key(survey_id,survey_version_id) references public.survey_versions(survey_id,id) on delete restrict
);
create index if not exists survey_responses_survey_submitted_idx on public.survey_responses(survey_id,submitted_at desc);
create index if not exists survey_responses_org_idx on public.survey_responses(organisation_id,submitted_at desc);
create or replace function public.set_survey_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
drop trigger if exists surveys_set_updated_at on public.surveys;
create trigger surveys_set_updated_at before update on public.surveys for each row execute function public.set_survey_updated_at();
