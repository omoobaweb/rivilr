import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { WorkspaceClient } from "@/components/workspace-client";

export const dynamic = "force-dynamic";

export default async function WorkspacePage() {
  if (!isSupabaseConfigured()) redirect("/setup");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: memberships, error: membershipError } = await supabase
    .from("org_memberships")
    .select("organisation_id, role, organisations(name)")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1);

  if (membershipError || !memberships?.length) {
    return <main className="setup-shell"><div className="setup-card"><Link className="auth-brand" href="/">rivilr<span>.</span></Link><h1>Your organisation is not ready</h1><p>We could not find an active organisation membership for this account. Confirm that the Phase 1 database migration has been applied, then contact the workspace owner if the issue continues.</p></div></main>;
  }

  const membership = memberships[0];
  const organisation = membership.organisations as unknown as { name: string } | null;
  const { data: projects } = await supabase.from("projects")
    .select("id, organisation_id, name, description, status, created_at, updated_at")
    .eq("organisation_id", membership.organisation_id)
    .order("updated_at", { ascending: false });

  return <WorkspaceClient organisationId={membership.organisation_id}
    organisationName={organisation?.name ?? "My organisation"} role={membership.role}
    email={user.email ?? ""} initialProjects={projects ?? []} />;
}
