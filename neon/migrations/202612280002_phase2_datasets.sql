-- RIVILR Phase 2: immutable source files, versioned datasets and exploration rows.
create table if not exists public.datasets (
 id uuid primary key default gen_random_uuid(),
 organisation_id uuid not null references public.organisations(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade,
 name text not null check (char_length(trim(name)) between 1 and 180),
 source_filename text not null, source_mime_type text not null,
 source_size_bytes bigint not null check (source_size_bytes > 0 and source_size_bytes <= 8388608),
 source_sha256 text not null check (source_sha256 ~ '^[a-f0-9]{64}$'),
 source_file bytea not null, current_version_id uuid,
 created_by text not null references public.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists datasets_project_updated_idx on public.datasets(project_id, updated_at desc);
create index if not exists datasets_org_created_idx on public.datasets(organisation_id, created_at desc);
create table if not exists public.dataset_versions (
 id uuid primary key default gen_random_uuid(),
 dataset_id uuid not null references public.datasets(id) on delete cascade,
 version_number integer not null check (version_number > 0),
 row_count integer not null check (row_count >= 0), column_count integer not null check (column_count > 0),
 schema jsonb not null, profile jsonb not null, parse_options jsonb not null default '{}'::jsonb,
 created_by text not null references public.users(id) on delete restrict, created_at timestamptz not null default now(),
 unique(dataset_id, version_number), unique(dataset_id, id)
);
alter table public.datasets drop constraint if exists datasets_current_version_fk;
alter table public.datasets add constraint datasets_current_version_fk
 foreign key (id, current_version_id) references public.dataset_versions(dataset_id, id) deferrable initially deferred;
create table if not exists public.dataset_columns (
 id uuid primary key default gen_random_uuid(), dataset_id uuid not null references public.datasets(id) on delete cascade,
 column_key text not null, ordinal integer not null check (ordinal >= 0), source_name text not null,
 display_name text not null, created_at timestamptz not null default now(),
 unique(dataset_id, column_key), unique(dataset_id, ordinal)
);
create table if not exists public.dataset_version_columns (
 dataset_version_id uuid not null references public.dataset_versions(id) on delete cascade,
 dataset_column_id uuid not null references public.dataset_columns(id) on delete cascade,
 inferred_type text not null check (inferred_type in ('text','number','date','boolean')),
 profile jsonb not null default '{}'::jsonb, primary key(dataset_version_id, dataset_column_id)
);
create table if not exists public.dataset_rows (
 dataset_version_id uuid not null references public.dataset_versions(id) on delete cascade,
 row_index integer not null check (row_index >= 0), row_data jsonb not null, primary key(dataset_version_id, row_index)
);
create index if not exists dataset_rows_version_idx on public.dataset_rows(dataset_version_id, row_index);
-- Reserved for a future durable worker; bounded imports currently complete synchronously.
create table if not exists public.dataset_import_jobs (
 id uuid primary key default gen_random_uuid(),
 organisation_id uuid not null references public.organisations(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade,
 created_by text not null references public.users(id) on delete restrict,
 status text not null check (status in ('queued','running','succeeded','failed','cancelled')),
 progress integer not null default 0 check (progress between 0 and 100), error_message text,
 dataset_id uuid references public.datasets(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists dataset_import_jobs_project_idx on public.dataset_import_jobs(project_id, created_at desc);
create or replace function public.set_dataset_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists datasets_set_updated_at on public.datasets;
create trigger datasets_set_updated_at before update on public.datasets for each row execute function public.set_dataset_updated_at();
