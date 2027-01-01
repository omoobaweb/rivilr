-- RIVILR tenant-isolation integrity: prevent cross-tenant ownership mismatches at the database boundary.
-- Apply after 202701010007_phase8_operational_security.sql.
-- These constraints complement (and do not replace) per-request Firebase membership checks.

-- Parent keys required by the composite foreign keys below.
create unique index if not exists projects_org_id_id_uq on public.projects(organisation_id, id);
create unique index if not exists datasets_org_project_id_id_uq on public.datasets(organisation_id, project_id, id);
create unique index if not exists surveys_org_project_id_id_uq on public.surveys(organisation_id, project_id, id);
create unique index if not exists dataset_visualisations_id_dataset_id_uq on public.dataset_visualisations(id, dataset_id);
create unique index if not exists dataset_dashboards_id_dataset_id_uq on public.dataset_dashboards(id, dataset_id);

-- Fail with a clear message instead of silently repairing inconsistent historical ownership.
do $$
declare invalid_count bigint;
begin
  select count(*) into invalid_count
  from public.datasets d
  left join public.projects p on p.id = d.project_id and p.organisation_id = d.organisation_id
  where p.id is null;
  if invalid_count > 0 then
    raise exception 'Tenant isolation migration blocked: % dataset rows have an organisation/project mismatch.', invalid_count;
  end if;

  select count(*) into invalid_count
  from public.surveys s
  left join public.projects p on p.id = s.project_id and p.organisation_id = s.organisation_id
  where p.id is null;
  if invalid_count > 0 then
    raise exception 'Tenant isolation migration blocked: % survey rows have an organisation/project mismatch.', invalid_count;
  end if;

  select count(*) into invalid_count
  from public.survey_responses r
  left join public.surveys s on s.id = r.survey_id
    and s.organisation_id = r.organisation_id and s.project_id = r.project_id
  where s.id is null;
  if invalid_count > 0 then
    raise exception 'Tenant isolation migration blocked: % survey responses have an ownership mismatch.', invalid_count;
  end if;

  select count(*) into invalid_count
  from public.analysis_runs a
  left join public.datasets d on d.id = a.dataset_id
    and d.organisation_id = a.organisation_id and d.project_id = a.project_id
  where d.id is null;
  if invalid_count > 0 then
    raise exception 'Tenant isolation migration blocked: % analysis rows have an ownership mismatch.', invalid_count;
  end if;

  select count(*) into invalid_count
  from public.ai_investigations a
  left join public.datasets d on d.id = a.dataset_id
    and d.organisation_id = a.organisation_id and d.project_id = a.project_id
  where d.id is null;
  if invalid_count > 0 then
    raise exception 'Tenant isolation migration blocked: % AI investigation rows have an ownership mismatch.', invalid_count;
  end if;

  select count(*) into invalid_count
  from public.dataset_visualisations v
  left join public.datasets d on d.id = v.dataset_id
    and d.organisation_id = v.organisation_id and d.project_id = v.project_id
  where d.id is null;
  if invalid_count > 0 then
    raise exception 'Tenant isolation migration blocked: % visualisation rows have an ownership mismatch.', invalid_count;
  end if;

  select count(*) into invalid_count
  from public.dataset_dashboards b
  left join public.datasets d on d.id = b.dataset_id
    and d.organisation_id = b.organisation_id and d.project_id = b.project_id
  where d.id is null;
  if invalid_count > 0 then
    raise exception 'Tenant isolation migration blocked: % dashboard rows have an ownership mismatch.', invalid_count;
  end if;

  select count(*) into invalid_count
  from public.dataset_import_jobs j
  left join public.projects p on p.id = j.project_id and p.organisation_id = j.organisation_id
  where p.id is null;
  if invalid_count > 0 then
    raise exception 'Tenant isolation migration blocked: % import-job rows have an ownership mismatch.', invalid_count;
  end if;

  select count(*) into invalid_count
  from public.dataset_dashboard_items i
  join public.dataset_dashboards b on b.id = i.dashboard_id
  join public.dataset_visualisations v on v.id = i.visualisation_id
  where b.dataset_id <> v.dataset_id
     or b.organisation_id <> v.organisation_id
     or b.project_id <> v.project_id;
  if invalid_count > 0 then
    raise exception 'Tenant isolation migration blocked: % dashboard items link charts from a different dataset or tenant.', invalid_count;
  end if;
end $$;

-- Enforce that every tenant-owned project child belongs to the same organisation.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'datasets_org_project_fk') then
    alter table public.datasets add constraint datasets_org_project_fk
      foreign key (organisation_id, project_id)
      references public.projects(organisation_id, id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'surveys_org_project_fk') then
    alter table public.surveys add constraint surveys_org_project_fk
      foreign key (organisation_id, project_id)
      references public.projects(organisation_id, id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'dataset_import_jobs_org_project_fk') then
    alter table public.dataset_import_jobs add constraint dataset_import_jobs_org_project_fk
      foreign key (organisation_id, project_id)
      references public.projects(organisation_id, id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'analysis_runs_tenant_dataset_fk') then
    alter table public.analysis_runs add constraint analysis_runs_tenant_dataset_fk
      foreign key (organisation_id, project_id, dataset_id)
      references public.datasets(organisation_id, project_id, id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'ai_investigations_tenant_dataset_fk') then
    alter table public.ai_investigations add constraint ai_investigations_tenant_dataset_fk
      foreign key (organisation_id, project_id, dataset_id)
      references public.datasets(organisation_id, project_id, id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'dataset_visualisations_tenant_dataset_fk') then
    alter table public.dataset_visualisations add constraint dataset_visualisations_tenant_dataset_fk
      foreign key (organisation_id, project_id, dataset_id)
      references public.datasets(organisation_id, project_id, id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'dataset_dashboards_tenant_dataset_fk') then
    alter table public.dataset_dashboards add constraint dataset_dashboards_tenant_dataset_fk
      foreign key (organisation_id, project_id, dataset_id)
      references public.datasets(organisation_id, project_id, id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'survey_responses_tenant_survey_fk') then
    alter table public.survey_responses add constraint survey_responses_tenant_survey_fk
      foreign key (organisation_id, project_id, survey_id)
      references public.surveys(organisation_id, project_id, id) on delete cascade;
  end if;
end $$;

-- Dashboard items must point to a chart from the exact same dataset as their dashboard.
alter table public.dataset_dashboard_items add column if not exists dataset_id uuid;
update public.dataset_dashboard_items i
set dataset_id = b.dataset_id
from public.dataset_dashboards b
where b.id = i.dashboard_id and i.dataset_id is null;
alter table public.dataset_dashboard_items alter column dataset_id set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'dataset_dashboard_items_dashboard_dataset_fk') then
    alter table public.dataset_dashboard_items add constraint dataset_dashboard_items_dashboard_dataset_fk
      foreign key (dashboard_id, dataset_id)
      references public.dataset_dashboards(id, dataset_id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'dataset_dashboard_items_visualisation_dataset_fk') then
    alter table public.dataset_dashboard_items add constraint dataset_dashboard_items_visualisation_dataset_fk
      foreign key (visualisation_id, dataset_id)
      references public.dataset_visualisations(id, dataset_id) on delete cascade;
  end if;
end $$;

create index if not exists datasets_org_project_idx on public.datasets(organisation_id, project_id);
create index if not exists surveys_org_project_idx on public.surveys(organisation_id, project_id);
create index if not exists survey_responses_tenant_survey_idx on public.survey_responses(organisation_id, project_id, survey_id);
create index if not exists analysis_runs_tenant_dataset_idx on public.analysis_runs(organisation_id, project_id, dataset_id);
create index if not exists ai_investigations_tenant_dataset_idx on public.ai_investigations(organisation_id, project_id, dataset_id);
create index if not exists dataset_visualisations_tenant_dataset_idx on public.dataset_visualisations(organisation_id, project_id, dataset_id);
create index if not exists dataset_dashboards_tenant_dataset_idx on public.dataset_dashboards(organisation_id, project_id, dataset_id);
create index if not exists dataset_dashboard_items_dataset_idx on public.dataset_dashboard_items(dataset_id);

comment on constraint datasets_org_project_fk on public.datasets is 'Prevents a dataset from being assigned to a project in another organisation.';
comment on constraint analysis_runs_tenant_dataset_fk on public.analysis_runs is 'Prevents analysis metadata from crossing organisation/project/dataset boundaries.';
comment on constraint survey_responses_tenant_survey_fk on public.survey_responses is 'Prevents survey responses from being stored under a different tenant or project.';
