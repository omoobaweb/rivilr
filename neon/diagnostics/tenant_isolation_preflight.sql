-- Read-only tenant-isolation preflight.
-- Run against a NON-PRODUCTION Neon branch after migrations 001–007 and before migration 008.
-- Expected result: every mismatch_count is zero. This script does not modify data.

select 'datasets_with_wrong_project_organisation' as check_name, count(*)::bigint as mismatch_count
from public.datasets d
left join public.projects p on p.id = d.project_id and p.organisation_id = d.organisation_id
where p.id is null

union all
select 'surveys_with_wrong_project_organisation', count(*)::bigint
from public.surveys s
left join public.projects p on p.id = s.project_id and p.organisation_id = s.organisation_id
where p.id is null

union all
select 'survey_responses_with_wrong_survey_tenant', count(*)::bigint
from public.survey_responses r
left join public.surveys s on s.id = r.survey_id
  and s.organisation_id = r.organisation_id and s.project_id = r.project_id
where s.id is null

union all
select 'analysis_runs_with_wrong_dataset_tenant', count(*)::bigint
from public.analysis_runs a
left join public.datasets d on d.id = a.dataset_id
  and d.organisation_id = a.organisation_id and d.project_id = a.project_id
where d.id is null

union all
select 'ai_investigations_with_wrong_dataset_tenant', count(*)::bigint
from public.ai_investigations a
left join public.datasets d on d.id = a.dataset_id
  and d.organisation_id = a.organisation_id and d.project_id = a.project_id
where d.id is null

union all
select 'visualisations_with_wrong_dataset_tenant', count(*)::bigint
from public.dataset_visualisations v
left join public.datasets d on d.id = v.dataset_id
  and d.organisation_id = v.organisation_id and d.project_id = v.project_id
where d.id is null

union all
select 'dashboards_with_wrong_dataset_tenant', count(*)::bigint
from public.dataset_dashboards b
left join public.datasets d on d.id = b.dataset_id
  and d.organisation_id = b.organisation_id and d.project_id = b.project_id
where d.id is null

union all
select 'import_jobs_with_wrong_project_organisation', count(*)::bigint
from public.dataset_import_jobs j
left join public.projects p on p.id = j.project_id and p.organisation_id = j.organisation_id
where p.id is null

union all
select 'import_jobs_referencing_wrong_tenant_dataset', count(*)::bigint
from public.dataset_import_jobs j
join public.datasets d on d.id = j.dataset_id
where j.dataset_id is not null
  and (j.organisation_id <> d.organisation_id or j.project_id <> d.project_id)

union all
select 'version_columns_linking_different_datasets', count(*)::bigint
from public.dataset_version_columns dvc
join public.dataset_versions dv on dv.id = dvc.dataset_version_id
join public.dataset_columns dc on dc.id = dvc.dataset_column_id
where dv.dataset_id <> dc.dataset_id

union all
select 'dashboard_items_linking_different_datasets', count(*)::bigint
from public.dataset_dashboard_items i
join public.dataset_dashboards b on b.id = i.dashboard_id
join public.dataset_visualisations v on v.id = i.visualisation_id
where b.dataset_id <> v.dataset_id
   or b.organisation_id <> v.organisation_id
   or b.project_id <> v.project_id

order by check_name;
