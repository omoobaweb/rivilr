import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";
type Context = { params: Promise<{ datasetId: string; visualisationId: string }> };
export const runtime = "nodejs";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function DELETE(_request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { datasetId, visualisationId } = await context.params;
  if (!uuid.test(datasetId) || !uuid.test(visualisationId)) return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
  const sql = getDb();
  const rows = await sql`DELETE FROM dataset_visualisations v USING datasets d, org_memberships m
    WHERE v.id=${visualisationId} AND v.dataset_id=${datasetId} AND d.id=v.dataset_id
      AND m.organisation_id=d.organisation_id AND m.user_id=${user.id} AND m.status='active'
    RETURNING v.id,v.organisation_id`;
  if (!rows.length) return NextResponse.json({ error: "Visualisation not found or access denied." }, { status: 404 });
  await sql`INSERT INTO audit_events(organisation_id,actor_id,action,resource_type,resource_id,metadata)
    VALUES(${rows[0].organisation_id},${user.id},'visualisation.deleted','dataset_visualisation',${visualisationId},${JSON.stringify({ datasetId })})`;
  return NextResponse.json({ deleted: true });
}
