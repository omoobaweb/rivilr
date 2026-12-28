import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";

type Context = { params: Promise<{ datasetId: string }> };
export const runtime = "nodejs";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { datasetId } = await context.params;
  if (!uuid.test(datasetId)) return NextResponse.json({ error: "Invalid dataset ID." }, { status: 400 });
  const sql = getDb();
  const rows = await sql`SELECT d.id, d.project_id, d.organisation_id, d.name, d.source_filename, d.source_size_bytes,
    d.source_sha256, d.created_at, v.id AS version_id, v.version_number, v.row_count, v.column_count,
    v.schema, v.profile, v.parse_options
    FROM datasets d JOIN dataset_versions v ON v.id = d.current_version_id
    JOIN org_memberships m ON m.organisation_id = d.organisation_id
    WHERE d.id = ${datasetId} AND m.user_id = ${user.id} AND m.status = 'active' LIMIT 1`;
  if (!rows.length) return NextResponse.json({ error: "Dataset not found or access denied." }, { status: 404 });
  const columns = await sql`SELECT c.id, c.ordinal, c.source_name, c.display_name, vc.inferred_type, vc.profile
    FROM dataset_columns c JOIN dataset_version_columns vc ON vc.dataset_column_id = c.id
    WHERE c.dataset_id = ${datasetId} AND vc.dataset_version_id = ${rows[0].version_id} ORDER BY c.ordinal`;
  return NextResponse.json({ dataset: rows[0], columns });
}
