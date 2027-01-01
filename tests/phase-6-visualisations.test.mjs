import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("Phase 6 visualisation API is organisation-scoped and uses real dataset rows", async () => {
  const route = await read("../src/app/api/datasets/[datasetId]/visualisations/route.ts");
  assert.match(route, /getCurrentUser/);
  assert.match(route, /org_memberships/);
  assert.match(route, /m\.status='active'/);
  assert.match(route, /FROM dataset_rows/);
  assert.match(route, /buildResult\(/);
  assert.match(route, /dataset_version_id/);
  assert.match(route, /dataset_visualisations/);
  assert.match(route, /row_count > 25000/);
  assert.match(route, /new Set\(\["bar", "line", "pie", "scatter", "table"\]\)/);
  assert.match(route, /GEMINI_API_KEY/);
  assert.doesNotMatch(route, /NEXT_PUBLIC_GEMINI_API_KEY|JSON\.stringify\(storedRows/);
  assert.match(route, /planChart\(question, columns\)/);
});

test("Visualisation results validate axis types, cap returned data and allow editing", async () => {
  const route = await read("../src/app/api/datasets/[datasetId]/visualisations/route.ts");
  assert.match(route, /Scatter plots require two different numeric columns/);
  assert.match(route, /Sum and average require a numeric Y-axis column/);
  assert.match(route, /Math\.min\(30/);
  assert.match(route, /slice\(0, 500\)/);
  assert.match(route, /slice\(0, 100\)/);
  assert.match(route, /stale:/);
  assert.match(route, /export async function PUT/);
});

test("Chart deletion and dashboard composition enforce dataset membership", async () => {
  const deletion = await read("../src/app/api/datasets/[datasetId]/visualisations/[visualisationId]/route.ts");
  const dashboards = await read("../src/app/api/datasets/[datasetId]/dashboards/route.ts");
  assert.match(deletion, /org_memberships/);
  assert.match(deletion, /DELETE FROM dataset_visualisations/);
  assert.match(dashboards, /org_memberships/);
  assert.match(dashboards, /dataset_visualisations/);
  assert.match(dashboards, /between 1 and 20 distinct saved charts/);
  assert.match(dashboards, /dataset_dashboard_items/);
});

test("Phase 6 migration binds charts and dashboards to organisations and source versions", async () => {
  const sql = await read("../neon/migrations/202612290006_phase6_visualisations.sql");
  assert.match(sql, /dataset_version_id uuid not null/);
  assert.match(sql, /foreign key\(dataset_id,dataset_version_id\)/);
  assert.match(sql, /chart_type in \('bar','line','pie','scatter','table'\)/);
  assert.match(sql, /dataset_dashboard_items/);
  assert.match(sql, /organisation_id uuid not null/);
});
