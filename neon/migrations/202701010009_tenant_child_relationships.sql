-- RIVILR tenant-isolation follow-up: bind import-job dataset references and version columns.
-- Apply after 202701010008_tenant_isolation_constraints.sql.

-- Stop before changing the schema if existing cross-dataset references are present.
do $$
declare invalid_count bigint;
begin
  select count(*) into invalid_count
  from public.dataset_import_jobs j
  join public.datasets d on d.id = j.dataset_id
  where j.dataset_id is not null
    and (j.organisation_id <> d.organisation_id or j.project_id <> d.project_id);
  if invalid_count > 0 then
    raise exception 'Tenant isolation migration blocked: % import jobs reference a dataset outside their organisation/project.', invalid_count;
  end if;

  select count(*) into invalid_count
  from public.dataset_version_columns dvc
  join public.dataset_versions dv on dv.id = dvc.dataset_version_id
  join public.dataset_columns dc on dc.id = dvc.dataset_column_id
  where dv.dataset_id <> dc.dataset_id;
  if invalid_count > 0 then
    raise exception 'Tenant isolation migration blocked: % version-column rows connect different datasets.', invalid_count;
  end if;
end $$;

create unique index if not exists dataset_columns_dataset_id_id_uq
  on public.dataset_columns(dataset_id, id);

-- Add explicit dataset identity so both sides of the relationship can be constrained.
alter table public.dataset_version_columns add column if not exists dataset_id uuid;
update public.dataset_version_columns dvc
set dataset_id = dv.dataset_id
from public.dataset_versions dv
where dv.id = dvc.dataset_version_id
  and dvc.dataset_id is null;
alter table public.dataset_version_columns alter column dataset_id set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'dataset_import_jobs_tenant_dataset_fk') then
    alter table public.dataset_import_jobs add constraint dataset_import_jobs_tenant_dataset_fk
      foreign key (organisation_id, project_id, dataset_id)
      references public.datasets(organisation_id, project_id, id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'dataset_version_columns_version_dataset_fk') then
    alter table public.dataset_version_columns add constraint dataset_version_columns_version_dataset_fk
      foreign key (dataset_id, dataset_version_id)
      references public.dataset_versions(dataset_id, id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'dataset_version_columns_column_dataset_fk') then
    alter table public.dataset_version_columns add constraint dataset_version_columns_column_dataset_fk
      foreign key (dataset_id, dataset_column_id)
      references public.dataset_columns(dataset_id, id) on delete cascade;
  end if;
end $$;

create index if not exists dataset_version_columns_dataset_idx
  on public.dataset_version_columns(dataset_id, dataset_version_id, dataset_column_id);

comment on constraint dataset_import_jobs_tenant_dataset_fk on public.dataset_import_jobs is
  'Prevents an import job from referencing a dataset owned by another organisation or project.';
comment on constraint dataset_version_columns_version_dataset_fk on public.dataset_version_columns is
  'Ensures a dataset version column association belongs to the version dataset.';
comment on constraint dataset_version_columns_column_dataset_fk on public.dataset_version_columns is
  'Ensures a dataset version column association belongs to the column dataset.';
