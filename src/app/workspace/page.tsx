import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";
import { WorkspaceClient } from "@/components/workspace-client";

export const dynamic = "force-dynamic";
type Project = { id: string; organisation_id: string; name: string; description: string | null; status: "active" | "archived"; created_at: string; updated_at: string };

export default async function WorkspacePage() {
  if (!isDatabaseConfigured()) redirect("/setup");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const sql = getDb();
  const memberships = await sql`SELECT o.id AS organisation_id, o.name AS organisation_name, m.role
    FROM org_memberships m JOIN organisations o ON o.id = m.organisation_id
    WHERE m.user_id = ${user.id} AND m.status = 'active'
    ORDER BY m.created_at ASC LIMIT 1`;
  if (!memberships.length) {
    return <main className="setup-shell"><div className="setup-card"><Link className="auth-brand" href="/">rivilr<span>.</span></Link><h1>Your organisation is not ready</h1><p>We could not find an active organisation membership for this account. Confirm that the Neon migration has been applied, then sign out and sign in again.</p></div></main>;
  }
  const membership = memberships[0] as { organisation_id: string; organisation_name: string; role: string };
  const projects = await sql`SELECT id, organisation_id, name, description, status, created_at, updated_at
    FROM projects WHERE organisation_id = ${membership.organisation_id} ORDER BY updated_at DESC`;
  return <WorkspaceClient organisationId={membership.organisation_id} organisationName={membership.organisation_name}
    role={membership.role} email={user.email} initialProjects={projects as Project[]} />;
}