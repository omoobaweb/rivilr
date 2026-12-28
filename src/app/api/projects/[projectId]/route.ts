import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";
import { isUuid, parseProjectInput } from "@/lib/projects/validation.mjs";

type Context = { params: Promise<{ projectId: string }> };
export const runtime = "nodejs";

export async function PATCH(request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Neon database is not configured.", code: "CONFIGURATION_REQUIRED" }, { status: 503 });
  const { projectId } = await context.params;
  if (!isUuid(projectId)) return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Enter project details." }, { status: 400 });
  const input = body as { name?: unknown; description?: unknown; status?: unknown };
  let name: string | null = null;
  let description: string | null = null;
  if (input.name !== undefined) {
    const parsedName = parseProjectInput({ name: input.name, description: "" });
    if (!parsedName.ok) return NextResponse.json({ error: parsedName.error }, { status: 400 });
    name = parsedName.data.name;
  }
  if (input.description !== undefined) {
    const parsedDescription = parseProjectInput({ name: "Valid", description: input.description });
    if (!parsedDescription.ok) return NextResponse.json({ error: parsedDescription.error }, { status: 400 });
    description = parsedDescription.data.description;
  }
  let status: string | null = null;
  if (input.status !== undefined) {
    if (input.status !== "active" && input.status !== "archived") return NextResponse.json({ error: "Invalid project status." }, { status: 400 });
    status = input.status;
  }
  if (name === null && description === null && status === null) return NextResponse.json({ error: "No valid changes supplied." }, { status: 400 });
  const sql = getDb();
  const rows = await sql`WITH updated AS (
      UPDATE projects p SET name = COALESCE(${name}, p.name), description = COALESCE(${description}, p.description), status = COALESCE(${status}, p.status), updated_at = now()
      WHERE p.id = ${projectId} AND EXISTS (SELECT 1 FROM org_memberships m WHERE m.organisation_id = p.organisation_id AND m.user_id = ${user.id} AND m.status = 'active')
      RETURNING p.id, p.organisation_id, p.name, p.description, p.status, p.created_at, p.updated_at
    ), audit AS (
      INSERT INTO audit_events (organisation_id, actor_id, action, resource_type, resource_id, metadata)
      SELECT organisation_id, ${user.id}, 'project.updated', 'project', id, jsonb_build_object('name', name, 'status', status) FROM updated
    )
    SELECT id, organisation_id, name, description, status, created_at, updated_at FROM updated`;
  if (!rows.length) return NextResponse.json({ error: "Project not found or you do not have access." }, { status: 404 });
  return NextResponse.json({ project: rows[0] });
}

export async function DELETE(_request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Neon database is not configured.", code: "CONFIGURATION_REQUIRED" }, { status: 503 });
  const { projectId } = await context.params;
  if (!isUuid(projectId)) return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const sql = getDb();
  const rows = await sql`WITH deleted AS (
      DELETE FROM projects p USING org_memberships m
      WHERE p.id = ${projectId} AND m.organisation_id = p.organisation_id AND m.user_id = ${user.id} AND m.role = 'owner' AND m.status = 'active'
      RETURNING p.id, p.organisation_id, p.name
    ), audit AS (
      INSERT INTO audit_events (organisation_id, actor_id, action, resource_type, resource_id, metadata)
      SELECT organisation_id, ${user.id}, 'project.deleted', 'project', id, jsonb_build_object('name', name) FROM deleted
    )
    SELECT id FROM deleted`;
  if (!rows.length) return NextResponse.json({ error: "Project not found or owner permission required." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}