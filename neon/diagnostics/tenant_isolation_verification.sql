-- Read-only post-migration verification for migration 008.
-- Expected: missing_constraints = 0, dashboard_items_missing_dataset_id = 0,
-- dashboard_items_linking_different_datasets = 0.

with required_constraints(constraint_name) as (
  values
    ('datasets_org_project_fk'),
    ('surveys_org_project_fk'),
    ('dataset_import_jobs_org_project_fk'),
    ('analysis_runs_tenant_dataset_fk'),
    ('ai_investigations_tenant_dataset_fk'),
    ('dataset_visualisations_tenant_dataset_fk'),
    ('dataset_dashboards_tenant_dataset_fk'),
    ('survey_responses_tenant_survey_fk'),
    ('dataset_dashboard_items_dashboard_dataset_fk'),
    ('dataset_dashboard_items_visualisation_dataset_fk')
)
select count(*)::bigint as missing_constraints
from required_constraints r
where not exists (
  select 1 from pg_constraint c
  where c.conname = r.constraint_name
    and c.contype = 'f'
);

select count(*)::bigint as dashboard_items_missing_dataset_id
from public.dataset_dashboard_items
where dataset_id is null;

select count(*)::bigint as dashboard_items_linking_different_datasets
from public.dataset_dashboard_items i
join public.dataset_dashboards b on b.id = i.dashboard_id
join public.dataset_visualisations v on v.id = i.visualisation_id
where i.dataset_id <> b.dataset_id
   or i.dataset_id <> v.dataset_id;
