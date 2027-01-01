import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";
type Context = { params: Promise<{ datasetId: string }> };
export const runtime = "nodejs";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
async function datasetAccess(datasetId: string, userId: string) {
  const sql = getDb();
  const rows = await sql`SELECT d.id,d.project_id,d.organisation_id,d.current_version_id
    FROM datasets d JOIN org_memberships m ON m.organisation_id=d.organisation_id
    WHERE d.id=${datasetId} AND m.user_id=${userId} AND m.status='active' LIMIT 1`;
  return rows[0] as { id: string; project_id: string; organisation_id: string; current_version_id: string } | undefined;
}
export async function GET(_request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { datasetId } = await context.params;
  if (!uuid.test(datasetId)) return NextResponse.json({ error: "Invalid dataset ID." }, { status: 400 });
  const dataset = await datasetAccess(datasetId, user.id);
  if (!dataset) return NextResponse.json({ error: "Dataset not found or access denied." }, { status: 404 });
  const sql = getDb();
  const dashboards = await sql`SELECT id,name,created_at,updated_at FROM dataset_dashboards
    WHERE dataset_id=${datasetId} ORDER BY updated_at DESC LIMIT 30`;
  const items = dashboards.length ? await sql`SELECT i.dashboard_id,i.position,v.id AS visualisation_id,v.name,v.chart_type,v.config,v.result,v.dataset_version_id
    FROM dataset_dashboard_items i JOIN dataset_visualisations v ON v.id=i.visualisation_id
    WHERE i.dashboard_id IN (SELECT id FROM dataset_dashboards WHERE dataset_id=${datasetId}) ORDER BY i.position ASC` : [];
  return NextResponse.json({ dashboards: dashboards.map(dashboard => ({
    ...dashboard,
    visualisations: items.filter(item => String(item.dashboard_id) === String(dashboard.id)).map(item => ({
      id: item.visualisation_id, name: item.name, chart_type: item.chart_type, config: item.config,
      result: item.result, stale: String(item.dataset_version_id) !== dataset.current_version_id
    }))
  })) });
}
export async function POST(request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { datasetId } = await context.params;
  if (!uuid.test(datasetId)) return NextResponse.json({ error: "Invalid dataset ID." }, { status: 400 });
  const dataset = await datasetAccess(datasetId, user.id);
  if (!dataset) return NextResponse.json({ error: "Dataset not found or access denied." }, { status: 404 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch { return NextResponse.json({ error: "Send a valid dashboard definition." }, { status: 400 }); }
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
  const ids = Array.isArray(body.visualisationIds) ? body.visualisationIds : [];
  if (name.length < 2 || ids.length < 1 || ids.length > 20 || ids.some(id => typeof id !== "string" || !uuid.test(id)) || new Set(ids).size !== ids.length) {
    return NextResponse.json({ error: "Provide a dashboard name and between 1 and 20 distinct saved charts." }, { status: 400 });
  }
  const sql = getDb();
  const charts = await sql`SELECT id FROM dataset_visualisations WHERE dataset_id=${datasetId}
    AND id = ANY(${ids as string[]}::uuid[]) AND organisation_id=${dataset.organisation_id}`;
  if (charts.length !== ids.length) return NextResponse.json({ error: "One or more charts do not belong to this dataset." }, { status: 400 });
  const dashboardId = randomUUID();
  await sql`INSERT INTO dataset_dashboards(id,organisation_id,project_id,dataset_id,created_by,name)
    VALUES(${dashboardId},${dataset.organisation_id},${dataset.project_id},${datasetId},${user.id},${name})`;
  for (let position = 0; position < ids.length; position += 1) {
    await sql`INSERT INTO dataset_dashboard_items(dashboard_id,visualisation_id,dataset_id,position)
      VALUES(${dashboardId},${String(ids[position])},${datasetId},${position})`;
  }
  await sql`INSERT INTO audit_events(organisation_id,actor_id,action,resource_type,resource_id,metadata)
    VALUES(${dataset.organisation_id},${user.id},'dashboard.created','dataset_dashboard',${dashboardId},${JSON.stringify({ datasetId, chartCount: ids.length })})`;
  return NextResponse.json({ dashboard: { id: dashboardId, name, visualisationIds: ids, created_at: new Date().toISOString() } }, { status: 201 });
}
