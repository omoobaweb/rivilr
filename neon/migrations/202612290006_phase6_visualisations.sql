-- RIVILR Phase 6: saved, version-bound visualisations and dashboards.
create table if not exists public.dataset_visualisations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  dataset_id uuid not null references public.datasets(id) on delete cascade,
  dataset_version_id uuid not null,
  created_by text not null references public.users(id) on delete restrict,
  name text not null check (char_length(name) between 2 and 120),
  chart_type text not null check (chart_type in ('bar','line','pie','scatter','table')),
  config jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dataset_visualisations_dataset_version_fk
    foreign key(dataset_id,dataset_version_id)
    references public.dataset_versions(dataset_id,id) on delete restrict
);
create index if not exists dataset_visualisations_dataset_updated_idx
  on public.dataset_visualisations(dataset_id,updated_at desc);
create index if not exists dataset_visualisations_org_updated_idx
  on public.dataset_visualisations(organisation_id,updated_at desc);

create table if not exists public.dataset_dashboards (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  dataset_id uuid not null references public.datasets(id) on delete cascade,
  created_by text not null references public.users(id) on delete restrict,
  name text not null check (char_length(name) between 2 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.dataset_dashboard_items (
  dashboard_id uuid not null references public.dataset_dashboards(id) on delete cascade,
  visualisation_id uuid not null references public.dataset_visualisations(id) on delete cascade,
  position integer not null default 0,
  primary key(dashboard_id,visualisation_id)
);
create index if not exists dataset_dashboards_dataset_updated_idx
  on public.dataset_dashboards(dataset_id,updated_at desc);
