import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("tenant integrity migration binds tenant-owned records to their actual parent tenant", async () => {
  const migration = await read("../neon/migrations/202701010008_tenant_isolation_constraints.sql");
  for (const constraint of [
    "datasets_org_project_fk",
    "surveys_org_project_fk",
    "dataset_import_jobs_org_project_fk",
    "analysis_runs_tenant_dataset_fk",
    "ai_investigations_tenant_dataset_fk",
    "dataset_visualisations_tenant_dataset_fk",
    "dataset_dashboards_tenant_dataset_fk",
    "survey_responses_tenant_survey_fk",
    "dataset_dashboard_items_dashboard_dataset_fk",
    "dataset_dashboard_items_visualisation_dataset_fk"
  ]) assert.ok(migration.includes(constraint), "missing tenant constraint " + constraint);
  assert.match(migration, /organisation_id, project_id, dataset_id/);
  assert.match(migration, /organisation_id, project_id, survey_id/);
  assert.match(migration, /different dataset or tenant/);
  assert.match(migration, /alter column dataset_id set not null/);
  const dashboardRoute = await read("../src/app/api/datasets/[datasetId]/dashboards/route.ts");
  assert.match(dashboardRoute, /dataset_dashboard_items\(dashboard_id,visualisation_id,dataset_id,position\)/);
});

test("nested dataset relationships are bound to one dataset", async () => {
  const migration = await read("../neon/migrations/202701010009_tenant_child_relationships.sql");
  for (const constraint of [
    "dataset_import_jobs_tenant_dataset_fk",
    "dataset_version_columns_version_dataset_fk",
    "dataset_version_columns_column_dataset_fk"
  ]) assert.ok(migration.includes(constraint), "missing nested relationship constraint " + constraint);
  assert.match(migration, /dv\.dataset_id <> dc\.dataset_id/);
  const uploadRoute = await read("../src/app/api/projects/[projectId]/datasets/route.ts");
  assert.match(uploadRoute, /dataset_version_columns \(dataset_id, dataset_version_id, dataset_column_id, inferred_type, profile\)/);
});

test("dataset API reads and mutations require active organisation membership", async () => {
  const paths = [
    "../src/app/api/datasets/[datasetId]/route.ts",
    "../src/app/api/datasets/[datasetId]/rows/route.ts",
    "../src/app/api/datasets/[datasetId]/analyses/route.ts",
    "../src/app/api/datasets/[datasetId]/ai-analyst/route.ts",
    "../src/app/api/datasets/[datasetId]/dashboards/route.ts",
    "../src/app/api/datasets/[datasetId]/reports/route.ts",
    "../src/app/api/datasets/[datasetId]/visualisations/route.ts",
    "../src/app/api/datasets/[datasetId]/visualisations/[visualisationId]/route.ts"
  ];
  const sources = await Promise.all(paths.map(read));
  for (const source of sources) {
    assert.match(source, /getCurrentUser/);
    assert.match(source, /org_memberships/);
    assert.match(source, /status\s*=\s*'active'/);
  }
});

test("project and survey management routes enforce active membership before tenant data access", async () => {
  const paths = [
    "../src/app/api/projects/route.ts",
    "../src/app/api/projects/[projectId]/route.ts",
    "../src/app/api/projects/[projectId]/datasets/route.ts",
    "../src/app/api/projects/[projectId]/datasets/preview/route.ts",
    "../src/app/api/projects/[projectId]/surveys/route.ts",
    "../src/app/api/surveys/[surveyId]/route.ts",
    "../src/app/api/surveys/[surveyId]/publish/route.ts",
    "../src/app/api/surveys/[surveyId]/responses/route.ts"
  ];
  const sources = await Promise.all(paths.map(read));
  for (const source of sources) {
    assert.match(source, /getCurrentUser/);
    assert.match(source, /org_memberships/);
    assert.match(source, /status\s*=\s*'active'/);
  }
});

test("public survey submission exposes only published survey version and binds response to its tenant", async () => {
  const source = await read("../src/app/api/public/surveys/[surveyId]/responses/route.ts");
  assert.match(source, /s\.published_version_id/);
  assert.match(source, /s\[0\]\.status!=="published"/);
  assert.match(source, /s\.organisation_id/);
  assert.match(source, /s\.project_id/);
  assert.match(source, /survey_responses/);
  assert.doesNotMatch(source, /org_memberships/);
});
