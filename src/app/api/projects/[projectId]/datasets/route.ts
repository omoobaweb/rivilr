import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";
import { MAX_UPLOAD_BYTES, parseDatasetFile, profileRecords } from "@/lib/datasets/parser.mjs";
import { enforceRateLimit } from "@/lib/security/rate-limit";

type Context = { params: Promise<{ projectId: string }> };
export const runtime = "nodejs";
export const maxDuration = 60;
function isUuid(value: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
async function canAccessProject(projectId: string, userId: string) {
  const sql = getDb();
  const rows = await sql`SELECT p.id, p.organisation_id FROM projects p JOIN org_memberships m ON m.organisation_id = p.organisation_id
    WHERE p.id = ${projectId} AND m.user_id = ${userId} AND m.status = 'active' LIMIT 1`;
  return rows[0] as { id: string; organisation_id: string } | undefined;
}
export async function GET(_request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { projectId } = await context.params;
  if (!isUuid(projectId)) return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
  const project = await canAccessProject(projectId, user.id);
  if (!project) return NextResponse.json({ error: "Project not found or access denied." }, { status: 404 });
  const sql = getDb();
  const datasets = await sql`SELECT d.id, d.project_id, d.name, d.source_filename, d.source_size_bytes, d.source_sha256,
    d.created_at, v.id AS version_id, v.version_number, v.row_count, v.column_count, v.profile
    FROM datasets d LEFT JOIN dataset_versions v ON v.id = d.current_version_id
    WHERE d.project_id = ${projectId} AND d.organisation_id = ${project.organisation_id}
    ORDER BY d.updated_at DESC`;
  return NextResponse.json({ datasets });
}
export async function POST(request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let rate; try { rate = await enforceRateLimit({ scope: "dataset-upload", identifier: user.id, limit: 5, windowSeconds: 600 }); } catch { return NextResponse.json({ error: "Rate limiting is temporarily unavailable." }, { status: 503 }); }
  if (!rate.allowed) return NextResponse.json({ error: "Too many uploads. Please wait before trying again." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  const { projectId } = await context.params;
  if (!isUuid(projectId)) return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
  const project = await canAccessProject(projectId, user.id);
  if (!project) return NextResponse.json({ error: "Project not found or access denied." }, { status: 404 });
  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Send the file as multipart form data." }, { status: 400 }); }
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a CSV or XLSX file." }, { status: 400 });
  if (!file.size || file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "File must be between 1 byte and 8 MB." }, { status: 413 });
  const filename = file.name.replace(/[\\/]/g, "_").trim();
  const extension = filename.toLowerCase().split(".").pop();
  if (!["csv", "xlsx"].includes(extension ?? "")) return NextResponse.json({ error: "Only .csv and .xlsx files are supported." }, { status: 415 });
  const buffer = Buffer.from(await file.arrayBuffer());
  const delimiterValue = String(form.get("delimiter") ?? ",");
  const delimiter = [",", ";", "\t", "|"].includes(delimiterValue) ? delimiterValue : ",";
  const encoding = String(form.get("encoding") ?? "utf-8") === "latin1" ? "latin1" : "utf-8";
  const worksheet = String(form.get("worksheet") ?? "").slice(0, 120);
  const headerRow = Number(form.get("header_row") ?? 1);
  try {
    const parsed = await parseDatasetFile({ buffer, filename, delimiter, encoding, worksheet, headerRow });
    if (!parsed.records.length) return NextResponse.json({ error: "No data rows were found below the selected header." }, { status: 400 });
    const profile = profileRecords(parsed.headers, parsed.records);
    const datasetId = randomUUID(), versionId = randomUUID();
    const checksum = createHash("sha256").update(buffer).digest("hex");
    const name = String(form.get("name") ?? filename.replace(/\.[^.]+$/, "")).trim().slice(0, 180) || filename;
    const sql = getDb();
    await sql`INSERT INTO datasets
      (id, organisation_id, project_id, name, source_filename, source_mime_type, source_size_bytes, source_sha256, source_file, created_by)
      VALUES (${datasetId}, ${project.organisation_id}, ${projectId}, ${name}, ${filename}, ${extension === "csv" ? "text/csv" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"},
        ${buffer.length}, ${checksum}, decode(${buffer.toString("base64")}, 'base64'), ${user.id})`;
    try {
      await sql`INSERT INTO dataset_versions (id, dataset_id, version_number, row_count, column_count, schema, profile, parse_options, created_by)
        VALUES (${versionId}, ${datasetId}, 1, ${parsed.rowCount}, ${parsed.columnCount}, ${JSON.stringify(parsed.headers)}, ${JSON.stringify(profile)}, ${JSON.stringify({ delimiter, encoding, worksheet: parsed.selectedWorksheet, headerRow })}, ${user.id})`;
      const columnIds: string[] = [];
      for (let index = 0; index < parsed.headers.length; index += 1) {
        const columnId = randomUUID(); columnIds.push(columnId);
        await sql`INSERT INTO dataset_columns (id, dataset_id, column_key, ordinal, source_name, display_name)
          VALUES (${columnId}, ${datasetId}, ${"column_" + (index + 1)}, ${index}, ${parsed.headers[index]}, ${parsed.headers[index]})`;
        await sql`INSERT INTO dataset_version_columns (dataset_id, dataset_version_id, dataset_column_id, inferred_type, profile)
          VALUES (${datasetId}, ${versionId}, ${columnId}, ${String(profile.columns[index].inferredType)}, ${JSON.stringify(profile.columns[index])})`;
      }
      const chunkSize = 400;
      for (let offset = 0; offset < parsed.records.length; offset += chunkSize) {
        const chunk = parsed.records.slice(offset, offset + chunkSize).map((record, rowIndex) => ({
          row_index: offset + rowIndex,
          row_data: Object.fromEntries(record.map((value, index) => [columnIds[index], value]))
        }));
        await sql`INSERT INTO dataset_rows (dataset_version_id, row_index, row_data)
          SELECT ${versionId}, item.row_index, item.row_data
          FROM jsonb_to_recordset(${JSON.stringify(chunk)}::jsonb) AS item(row_index integer, row_data jsonb)`;
      }
      await sql`UPDATE datasets SET current_version_id = ${versionId} WHERE id = ${datasetId}`;
      await sql`INSERT INTO audit_events (organisation_id, actor_id, action, resource_type, resource_id, metadata)
        VALUES (${project.organisation_id}, ${user.id}, 'dataset.imported', 'dataset', ${datasetId}, ${JSON.stringify({ filename, rowCount: parsed.rowCount, columnCount: parsed.columnCount, checksum })})`;
    } catch (error) {
      await sql`DELETE FROM datasets WHERE id = ${datasetId}`;
      throw error;
    }
    return NextResponse.json({ dataset: { id: datasetId, project_id: projectId, name, source_filename: filename, source_size_bytes: buffer.length, source_sha256: checksum, version_id: versionId, version_number: 1, row_count: parsed.rowCount, column_count: parsed.columnCount, profile } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The file could not be imported.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
