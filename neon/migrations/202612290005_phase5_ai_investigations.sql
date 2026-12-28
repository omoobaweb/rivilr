-- RIVILR Phase 5: evidence-backed AI investigations.
create table if not exists public.ai_investigations (
 id uuid primary key default gen_random_uuid(),
 organisation_id uuid not null references public.organisations(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade,
 dataset_id uuid not null references public.datasets(id) on delete cascade,
 dataset_version_id uuid not null,
 created_by text not null references public.users(id) on delete restrict,
 question text not null check (char_length(question) between 4 and 1200),
 method text not null check (method in ('descriptive','frequency','crosstab','chi_square','t_test','anova','correlation')),
 parameters jsonb not null,
 result jsonb not null,
 explanation text not null,
 evidence jsonb not null,
 model text not null,
 engine_version text not null,
 created_at timestamptz not null default now(),
 constraint ai_investigations_dataset_version_fk foreign key(dataset_id,dataset_version_id) references public.dataset_versions(dataset_id,id) on delete restrict
);
create index if not exists ai_investigations_dataset_created_idx on public.ai_investigations(dataset_id,dataset_version_id,created_at desc);
create index if not exists ai_investigations_org_created_idx on public.ai_investigations(organisation_id,created_at desc);
