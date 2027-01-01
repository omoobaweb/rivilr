import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";

type Context = { params: Promise<{ datasetId: string }> };
export const runtime = "nodejs";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const chartTypes = new Set(["bar", "line", "pie", "scatter", "table"]);
const aggregations = new Set(["count", "sum", "average"]);
type Column = { id: string; display_name: string; inferred_type: string };
type Config = { chartType: string; xColumnId: string; yColumnId?: string; aggregation: string; title: string; limit?: number };
function numeric(value: unknown): number | null {
  if (value == null || String(value).trim() === "") return null;
  const parsed = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

async function planChart(question: string, columns: Column[]) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("AI chart generation is not configured. Add GEMINI_API_KEY to the server environment.");
  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").replace(/[^a-zA-Z0-9.-]/g, "");
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + encodeURIComponent(key), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text:
      "You are RIVILR's chart planner. Convert the request into one supported chart specification. Do not calculate or invent data. Return JSON only with chartType, xColumnId, yColumnId (or null), aggregation (count, sum, average), title. Supported chartType: bar, line, pie, scatter, table. Use exact column IDs from the schema. Scatter requires two different numeric columns. Sum and average require a numeric yColumnId. Use count when the user asks for counts or does not specify a numeric measure. Use table for a request to inspect records. Do not invent columns.\nREQUEST: " + question + "\nSCHEMA: " + JSON.stringify(columns.map(column => ({ id: column.id, label: column.display_name, type: column.inferred_type })))
    }] }], generationConfig: { temperature: 0.1, maxOutputTokens: 500, responseMimeType: "application/json" } }),
    signal: AbortSignal.timeout(30000)
  });
  const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  if (!response.ok) throw new Error("The AI chart planner could not complete this request (" + response.status + "). Check Gemini configuration and quota.");
  const text = payload.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("") || "";
  try { return JSON.parse(text) as Record<string, unknown>; }
  catch { throw new Error("The AI chart planner returned an invalid specification. Please rephrase the request."); }
}

async function getDataset(datasetId: string, userId: string) {
  const sql = getDb();
  const rows = await sql`SELECT d.id,d.project_id,d.organisation_id,d.current_version_id,v.version_number,v.row_count
    FROM datasets d JOIN dataset_versions v ON v.id=d.current_version_id
    JOIN org_memberships m ON m.organisation_id=d.organisation_id
    WHERE d.id=${datasetId} AND m.user_id=${userId} AND m.status='active' LIMIT 1`;
  return rows[0] as { id: string; project_id: string; organisation_id: string; current_version_id: string; version_number: number; row_count: number } | undefined;
}
function buildResult(rows: Array<{ row_data: Record<string, unknown> }>, columns: Column[], config: Config) {
  const x = columns.find(column => column.id === config.xColumnId);
  const y = config.yColumnId ? columns.find(column => column.id === config.yColumnId) : undefined;
  if (!x) throw new Error("Choose a valid category or X-axis column.");
  if (config.chartType === "scatter" && (!y || x.inferred_type !== "number" || y.inferred_type !== "number" || x.id === y.id)) {
    throw new Error("Scatter plots require two different numeric columns.");
  }
  if (config.aggregation !== "count" && (!y || y.inferred_type !== "number")) {
    throw new Error("Sum and average require a numeric Y-axis column.");
  }
  if (["line", "bar"].includes(config.chartType) && y && y.inferred_type !== "number") {
    throw new Error("The Y-axis must be numeric. Choose Count if you want to count records by category.");
  }
  const limit = Math.max(2, Math.min(30, Number(config.limit) || 20));
  if (config.chartType === "scatter") {
    const data = rows.flatMap(({ row_data }) => {
      const xv = numeric(row_data[x.id]), yv = numeric(row_data[y!.id]);
      return xv === null || yv === null ? [] : [{ x: xv, y: yv }];
    }).slice(0, 500);
    return { data, xLabel: x.display_name, yLabel: y!.display_name, totalPoints: data.length, truncated: rows.length > data.length };
  }
  if (config.chartType === "table") {
    const selected = columns.filter(column => [config.xColumnId, config.yColumnId].includes(column.id));
    const data = rows.slice(0, 100).map(({ row_data }) => Object.fromEntries(selected.map(column => [column.display_name, row_data[column.id] ?? ""])));
    return { columns: selected.map(column => column.display_name), data, totalRows: rows.length, truncated: rows.length > data.length };
  }
  const groups = new Map<string, { count: number; sum: number; valid: number }>();
  for (const { row_data } of rows) {
    const raw = row_data[x.id];
    if (raw == null || String(raw).trim() === "") continue;
    const key = String(raw).slice(0, 160);
    const group = groups.get(key) ?? { count: 0, sum: 0, valid: 0 };
    group.count += 1;
    if (y) {
      const value = numeric(row_data[y.id]);
      if (value !== null) { group.sum += value; group.valid += 1; }
    }
    groups.set(key, group);
  }
  const ordered = [...groups.entries()].sort((a, b) => config.aggregation === "count" ? b[1].count - a[1].count || a[0].localeCompare(b[0]) : b[1].sum - a[1].sum || a[0].localeCompare(b[0]));
  const data = ordered.slice(0, limit).map(([name, group]) => ({
    name,
    value: config.aggregation === "count" ? group.count : config.aggregation === "sum" ? group.sum : group.valid ? group.sum / group.valid : 0,
    count: group.count,
    valid: group.valid
  }));
  return { data, xLabel: x.display_name, yLabel: config.aggregation === "count" ? "Record count" : (y?.display_name ?? "Value"), totalCategories: groups.size, truncated: groups.size > data.length };
}
export async function GET(_request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { datasetId } = await context.params;
  if (!uuid.test(datasetId)) return NextResponse.json({ error: "Invalid dataset ID." }, { status: 400 });
  const dataset = await getDataset(datasetId, user.id);
  if (!dataset) return NextResponse.json({ error: "Dataset not found or access denied." }, { status: 404 });
  const sql = getDb();
  const visualisations = await sql`SELECT id,name,chart_type,config,result,dataset_version_id,created_at,updated_at
    FROM dataset_visualisations WHERE dataset_id=${datasetId} ORDER BY updated_at DESC LIMIT 50`;
  return NextResponse.json({ visualisations: visualisations.map(item => ({ ...item, stale: String(item.dataset_version_id) !== dataset.current_version_id })) });
}
export async function POST(request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { datasetId } = await context.params;
  if (!uuid.test(datasetId)) return NextResponse.json({ error: "Invalid dataset ID." }, { status: 400 });
  const dataset = await getDataset(datasetId, user.id);
  if (!dataset) return NextResponse.json({ error: "Dataset not found or access denied." }, { status: 404 });
  if (dataset.row_count > 25000) return NextResponse.json({ error: "Visualisation currently supports datasets with up to 25,000 rows." }, { status: 413 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch { return NextResponse.json({ error: "Send a valid chart configuration." }, { status: 400 }); }
  const question = typeof body.question === "string" ? body.question.trim().slice(0, 1000) : "";
  let chartType = String(body.chartType ?? "");
  let aggregation = String(body.aggregation ?? "count");
  let title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  let config: Config = { chartType, xColumnId: String(body.xColumnId ?? ""), yColumnId: typeof body.yColumnId === "string" ? body.yColumnId : undefined, aggregation, title, limit: Number(body.limit) || 20 };
  if ((!question && (!chartTypes.has(chartType) || !aggregations.has(aggregation) || !uuid.test(config.xColumnId) || (config.yColumnId && !uuid.test(config.yColumnId)) || title.length < 2)) || question.length > 1000) {
    return NextResponse.json({ error: "Provide a chart request or a valid chart title, type and dataset columns." }, { status: 400 });
  }
  try {
    const sql = getDb();
    const [columnRows, storedRows] = await Promise.all([
      sql`SELECT c.id,c.display_name,vc.inferred_type FROM dataset_columns c
        JOIN dataset_version_columns vc ON vc.dataset_column_id=c.id
        WHERE c.dataset_id=${datasetId} AND vc.dataset_version_id=${dataset.current_version_id} ORDER BY c.ordinal`,
      sql`SELECT row_data FROM dataset_rows WHERE dataset_version_id=${dataset.current_version_id} ORDER BY row_index LIMIT 25001`
    ]);
    if (storedRows.length > 25000) return NextResponse.json({ error: "This dataset exceeds the 25,000-row visualisation limit." }, { status: 413 });
    const columns = columnRows.map(column => ({ id: String(column.id), display_name: String(column.display_name), inferred_type: String(column.inferred_type) }));
    if (question) {
      const plan = await planChart(question, columns);
      chartType = String(plan.chartType ?? "");
      aggregation = String(plan.aggregation ?? "count");
      title = (typeof body.title === "string" && body.title.trim() ? body.title.trim() : String(plan.title ?? "AI-generated visualisation")).slice(0, 120);
      config = { chartType, xColumnId: String(plan.xColumnId ?? ""), yColumnId: typeof plan.yColumnId === "string" ? plan.yColumnId : undefined, aggregation, title, limit: 20 };
      if (!chartTypes.has(chartType) || !aggregations.has(aggregation) || !columns.some(column => column.id === config.xColumnId) || (config.yColumnId && !columns.some(column => column.id === config.yColumnId)) || title.length < 2) {
        return NextResponse.json({ error: "The AI chart planner returned unsupported columns or settings. Please clarify your request." }, { status: 422 });
      }
    }
    const result = buildResult(storedRows as Array<{ row_data: Record<string, unknown> }>, columns, config);
    const id = randomUUID();
    await sql`INSERT INTO dataset_visualisations(id,organisation_id,project_id,dataset_id,dataset_version_id,created_by,name,chart_type,config,result)
      VALUES(${id},${dataset.organisation_id},${dataset.project_id},${datasetId},${dataset.current_version_id},${user.id},${title},${chartType},${JSON.stringify(config)},${JSON.stringify(result)})`;
    await sql`INSERT INTO audit_events(organisation_id,actor_id,action,resource_type,resource_id,metadata)
      VALUES(${dataset.organisation_id},${user.id},'visualisation.created','dataset_visualisation',${id},${JSON.stringify({ datasetId, datasetVersion: dataset.version_number, chartType })})`;
    return NextResponse.json({ visualisation: { id, name: title, chart_type: chartType, config, result, dataset_version_id: dataset.current_version_id, stale: false, created_at: new Date().toISOString() } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create this visualisation.";
    return NextResponse.json({ error: message }, { status: /not configured/i.test(message) ? 503 : 422 });
  }
}

export async function PUT(request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { datasetId } = await context.params;
  if (!uuid.test(datasetId)) return NextResponse.json({ error: "Invalid dataset ID." }, { status: 400 });
  const dataset = await getDataset(datasetId, user.id);
  if (!dataset) return NextResponse.json({ error: "Dataset not found or access denied." }, { status: 404 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch { return NextResponse.json({ error: "Send a valid chart configuration." }, { status: 400 }); }
  const visualisationId = typeof body.visualisationId === "string" ? body.visualisationId : "";
  const chartType = String(body.chartType ?? "");
  const aggregation = String(body.aggregation ?? "count");
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  const config: Config = { chartType, xColumnId: String(body.xColumnId ?? ""), yColumnId: typeof body.yColumnId === "string" ? body.yColumnId : undefined, aggregation, title, limit: Number(body.limit) || 20 };
  if (!uuid.test(visualisationId) || !chartTypes.has(chartType) || !aggregations.has(aggregation) || !uuid.test(config.xColumnId) || (config.yColumnId && !uuid.test(config.yColumnId)) || title.length < 2) {
    return NextResponse.json({ error: "Provide a valid saved chart, title, chart type and dataset columns." }, { status: 400 });
  }
  try {
    const sql = getDb();
    const [existing, columnRows, storedRows] = await Promise.all([
      sql`SELECT id FROM dataset_visualisations WHERE id=${visualisationId} AND dataset_id=${datasetId} AND organisation_id=${dataset.organisation_id}`,
      sql`SELECT c.id,c.display_name,vc.inferred_type FROM dataset_columns c
        JOIN dataset_version_columns vc ON vc.dataset_column_id=c.id
        WHERE c.dataset_id=${datasetId} AND vc.dataset_version_id=${dataset.current_version_id} ORDER BY c.ordinal`,
      sql`SELECT row_data FROM dataset_rows WHERE dataset_version_id=${dataset.current_version_id} ORDER BY row_index LIMIT 25001`
    ]);
    if (!existing.length) return NextResponse.json({ error: "Visualisation not found or access denied." }, { status: 404 });
    if (storedRows.length > 25000) return NextResponse.json({ error: "This dataset exceeds the 25,000-row visualisation limit." }, { status: 413 });
    const columns = columnRows.map(column => ({ id: String(column.id), display_name: String(column.display_name), inferred_type: String(column.inferred_type) }));
    const result = buildResult(storedRows as Array<{ row_data: Record<string, unknown> }>, columns, config);
    await sql`UPDATE dataset_visualisations SET name=${title},chart_type=${chartType},config=${JSON.stringify(config)},result=${JSON.stringify(result)},dataset_version_id=${dataset.current_version_id},updated_at=now()
      WHERE id=${visualisationId} AND dataset_id=${datasetId}`;
    await sql`INSERT INTO audit_events(organisation_id,actor_id,action,resource_type,resource_id,metadata)
      VALUES(${dataset.organisation_id},${user.id},'visualisation.updated','dataset_visualisation',${visualisationId},${JSON.stringify({ datasetId, datasetVersion: dataset.version_number, chartType })})`;
    return NextResponse.json({ visualisation: { id: visualisationId, name: title, chart_type: chartType, config, result, dataset_version_id: dataset.current_version_id, stale: false, updated_at: new Date().toISOString() } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update this visualisation." }, { status: 422 });
  }
}
