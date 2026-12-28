import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";
import { isUuid, parseProjectInput } from "@/lib/projects/validation.mjs";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Neon database is not configured.", code: "CONFIGURATION_REQUIRED" }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const organisationId = new URL(request.url).searchParams.get("organisation_id");
  if (!isUuid(organisationId)) return NextResponse.json({ error: "A valid organisation is required." }, { status: 400 });
  const sql = getDb();
  const projects = await sql`SELECT p.id, p.organisation_id, p.name, p.description, p.status, p.created_at, p.updated_at
    FROM projects p JOIN org_memberships m ON m.organisation_id = p.organisation_id
    WHERE p.organisation_id = ${organisationId} AND m.user_id = ${user.id} AND m.status = 'active'
    ORDER BY p.updated_at DESC`;
  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Neon database is not configured.", code: "CONFIGURATION_REQUIRED" }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const parsed = parseProjectInput(body);
  const organisationId = body && typeof body === "object" && "organisation_id" in body ? (body as { organisation_id?: unknown }).organisation_id : null;
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  if (!isUuid(organisationId)) return NextResponse.json({ error: "A valid organisation is required." }, { status: 400 });
  const sql = getDb();
  const rows = await sql`WITH created AS (
      INSERT INTO projects (organisation_id, name, description, created_by)
      SELECT ${organisationId}, ${parsed.data.name}, ${parsed.data.description}, ${user.id}
      WHERE EXISTS (SELECT 1 FROM org_memberships WHERE organisation_id = ${organisationId} AND user_id = ${user.id} AND status = 'active')
      RETURNING id, organisation_id, name, description, status, created_at, updated_at, created_by
    ), audit AS (
      INSERT INTO audit_events (organisation_id, actor_id, action, resource_type, resource_id, metadata)
      SELECT organisation_id, created_by, 'project.created', 'project', id, jsonb_build_object('name', name) FROM created
    )
    SELECT id, organisation_id, name, description, status, created_at, updated_at FROM created`;
  if (!rows.length) return NextResponse.json({ error: "You do not have permission to create projects in this organisation." }, { status: 403 });
  return NextResponse.json({ project: rows[0] }, { status: 201 });
}