import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb, isDatabaseConfigured } from "@/lib/neon";
import { MAX_UPLOAD_BYTES, parseDatasetFile } from "@/lib/datasets/parser.mjs";
import { enforceRateLimit } from "@/lib/security/rate-limit";

type Context = { params: Promise<{ projectId: string }> };
export const runtime = "nodejs";
export async function POST(request: Request, context: Context) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let rate; try { rate = await enforceRateLimit({ scope: "dataset-preview", identifier: user.id, limit: 10, windowSeconds: 600 }); } catch { return NextResponse.json({ error: "Rate limiting is temporarily unavailable." }, { status: 503 }); }
  if (!rate.allowed) return NextResponse.json({ error: "Too many previews. Please wait before trying again." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  const { projectId } = await context.params;
  const sql = getDb();
  const access = await sql`SELECT p.id FROM projects p JOIN org_memberships m ON m.organisation_id = p.organisation_id
    WHERE p.id = ${projectId} AND m.user_id = ${user.id} AND m.status = 'active' LIMIT 1`;
  if (!access.length) return NextResponse.json({ error: "Project not found or access denied." }, { status: 404 });
  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Send the file as multipart form data." }, { status: 400 }); }
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a CSV or XLSX file." }, { status: 400 });
  if (!file.size || file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "File must be between 1 byte and 8 MB." }, { status: 413 });
  const filename = file.name.replace(/[\\/]/g, "_").trim();
  const extension = filename.toLowerCase().split(".").pop();
  if (!["csv", "xlsx"].includes(extension ?? "")) return NextResponse.json({ error: "Only .csv and .xlsx files are supported." }, { status: 415 });
  const delimiterValue = String(form.get("delimiter") ?? ",");
  const delimiter = [",", ";", "\t", "|"].includes(delimiterValue) ? delimiterValue : ",";
  const encoding = String(form.get("encoding") ?? "utf-8") === "latin1" ? "latin1" : "utf-8";
  const worksheet = String(form.get("worksheet") ?? "").slice(0, 120);
  const headerRow = Number(form.get("header_row") ?? 1);
  try {
    const parsed = await parseDatasetFile({ buffer: Buffer.from(await file.arrayBuffer()), filename, delimiter, encoding, worksheet, headerRow });
    return NextResponse.json({ preview: { headers: parsed.headers, rows: parsed.records.slice(0, 10), rowCount: parsed.rowCount, columnCount: parsed.columnCount, worksheetNames: parsed.worksheetNames, selectedWorksheet: parsed.selectedWorksheet, headerRow } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Preview failed." }, { status: 422 });
  }
}
