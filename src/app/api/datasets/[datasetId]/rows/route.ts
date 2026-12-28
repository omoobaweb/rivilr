import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";

type Context = { params: Promise<{ datasetId: string }> };
export const runtime = "nodejs";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { datasetId } = await context.params;
  if (!uuid.test(datasetId)) return NextResponse.json({ error: "Invalid dataset ID." }, { status: 400 });
  const params = new URL(request.url).searchParams;
  const page = Math.max(1, Math.min(100000, Number(params.get("page") ?? 1) || 1));
  const pageSize = Math.max(10, Math.min(100, Number(params.get("page_size") ?? 25) || 25));
  const search = (params.get("search") ?? "").trim().slice(0, 100);
  const sortColumn = params.get("sort") ?? "";
  const direction = params.get("direction") === "desc" ? "desc" : "asc";
  const sql = getDb();
  const access = await sql`SELECT d.current_version_id FROM datasets d JOIN org_memberships m ON m.organisation_id = d.organisation_id
    WHERE d.id = ${datasetId} AND m.user_id = ${user.id} AND m.status = 'active' LIMIT 1`;
  if (!access.length) return NextResponse.json({ error: "Dataset not found or access denied." }, { status: 404 });
  const versionId = String(access[0].current_version_id);
  let columnId: string | null = null;
  if (sortColumn) {
    const allowed = await sql`SELECT c.id FROM dataset_columns c WHERE c.dataset_id = ${datasetId} AND c.id = ${sortColumn} LIMIT 1`;
    if (allowed.length) columnId = String(allowed[0].id);
  }
  const needle = search ? "%" + search.replace(/[\\%_]/g, "\\$&") + "%" : null;
  const totalRows = await sql`SELECT count(*)::int AS total FROM dataset_rows
    WHERE dataset_version_id = ${versionId} AND (${needle}::text IS NULL OR row_data::text ILIKE ${needle})`;
  const total = Number(totalRows[0]?.total ?? 0);
  let resultRows;
  if (columnId) {
    resultRows = await sql`SELECT row_index, row_data FROM dataset_rows
      WHERE dataset_version_id = ${versionId} AND (${needle}::text IS NULL OR row_data::text ILIKE ${needle})
      ORDER BY CASE WHEN ${direction} = 'asc' THEN row_data ->> ${columnId} END ASC,
        CASE WHEN ${direction} = 'desc' THEN row_data ->> ${columnId} END DESC, row_index ASC
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`;
  } else {
    resultRows = await sql`SELECT row_index, row_data FROM dataset_rows
      WHERE dataset_version_id = ${versionId} AND (${needle}::text IS NULL OR row_data::text ILIKE ${needle})
      ORDER BY row_index ASC LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`;
  }
  return NextResponse.json({ rows: resultRows, page, page_size: pageSize, total, total_pages: Math.max(1, Math.ceil(total / pageSize)), search });
}
