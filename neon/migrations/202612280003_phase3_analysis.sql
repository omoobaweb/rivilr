-- RIVILR Phase 3: reproducible deterministic statistical analysis runs.
create table if not exists public.analysis_runs (
 id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade, dataset_id uuid not null references public.datasets(id) on delete cascade,
 dataset_version_id uuid not null, created_by text not null references public.users(id) on delete restrict,
 method text not null check (method in ('descriptive','frequency','crosstab','chi_square','t_test','anova','correlation')),
 method_version text not null default '1', variables jsonb not null default '[]'::jsonb, parameters jsonb not null, result jsonb not null,
 sample_size integer not null check (sample_size >= 0), missing_count integer not null default 0 check (missing_count >= 0), engine_version text not null, created_at timestamptz not null default now()
);
create index if not exists analysis_runs_dataset_created_idx on public.analysis_runs(dataset_id,dataset_version_id,created_at desc);
create index if not exists analysis_runs_org_created_idx on public.analysis_runs(organisation_id,created_at desc);

alter table public.analysis_runs drop constraint if exists analysis_runs_dataset_version_fk;
alter table public.analysis_runs add constraint analysis_runs_dataset_version_fk foreign key (dataset_id,dataset_version_id) references public.dataset_versions(dataset_id,id) on delete restrict;
