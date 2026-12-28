import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";
import { ProjectDatasetsClient } from "@/components/project-datasets-client";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ projectId: string }> };
export default async function ProjectDatasetsPage({ params }: Context) {
  if (!isDatabaseConfigured()) redirect("/setup");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { projectId } = await params;
  const sql = getDb();
  const projects = await sql`SELECT p.id, p.name FROM projects p JOIN org_memberships m ON m.organisation_id = p.organisation_id
    WHERE p.id = ${projectId} AND m.user_id = ${user.id} AND m.status = 'active' LIMIT 1`;
  if (!projects.length) notFound();
  const datasets = await sql`SELECT d.id, d.project_id, d.name, d.source_filename, d.source_size_bytes, d.created_at,
    v.version_number, v.row_count, v.column_count, v.profile
    FROM datasets d LEFT JOIN dataset_versions v ON v.id = d.current_version_id
    WHERE d.project_id = ${projectId} ORDER BY d.updated_at DESC`;
  return <main className="workspace-shell"><div className="workspace-content">
    <div style={{display:"flex",justifyContent:"flex-end",marginBottom:16}}><Link className="survey-primary" href={"/workspace/projects/"+projectId+"/surveys"}>Open Survey Studio →</Link></div>
    <ProjectDatasetsClient projectId={projectId} projectName={String(projects[0].name)} initialDatasets={datasets as never} />
  </div></main>;
}
