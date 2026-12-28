import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";
import { DatasetDetailClient } from "@/components/dataset-detail-client";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ datasetId: string }> };
export default async function DatasetDetailPage({ params }: Context) {
  if (!isDatabaseConfigured()) redirect("/setup");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { datasetId } = await params;
  const sql = getDb();
  const datasets = await sql`SELECT d.id, d.project_id, d.organisation_id, d.name, d.source_filename, d.source_size_bytes,
    d.source_sha256, v.id AS version_id, v.version_number, v.row_count, v.column_count, v.profile, p.name AS project_name
    FROM datasets d JOIN dataset_versions v ON v.id = d.current_version_id
    JOIN projects p ON p.id = d.project_id JOIN org_memberships m ON m.organisation_id = d.organisation_id
    WHERE d.id = ${datasetId} AND m.user_id = ${user.id} AND m.status = 'active' LIMIT 1`;
  if (!datasets.length) notFound();
  const columns = await sql`SELECT c.id, c.ordinal, c.source_name, c.display_name, vc.inferred_type, vc.profile
    FROM dataset_columns c JOIN dataset_version_columns vc ON vc.dataset_column_id = c.id
    WHERE c.dataset_id = ${datasetId} AND vc.dataset_version_id = ${datasets[0].version_id} ORDER BY c.ordinal`;
  return <main className="workspace-shell"><div className="workspace-content">
    <DatasetDetailClient dataset={datasets[0] as never} columns={columns as never} projectName={String(datasets[0].project_name)} />
  </div></main>;
}
