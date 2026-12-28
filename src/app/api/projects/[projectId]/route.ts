import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isUuid, parseProjectInput } from "@/lib/projects/validation";

type Context = { params: Promise<{ projectId: string }> };

export async function PATCH(request: Request, context: Context) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Workspace services are not configured.", code: "CONFIGURATION_REQUIRED" }, { status: 503 });
  const { projectId } = await context.params;
  if (!isUuid(projectId)) return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Enter project details." }, { status: 400 });

  const input = body as { name?: unknown; description?: unknown; status?: unknown };
  const updates: Record<string, string> = {};
  if (input.name !== undefined || input.description !== undefined) {
    const parsed = parseProjectInput({ name: input.name, description: input.description ?? "" });
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    updates.name = parsed.data.name;
    updates.description = parsed.data.description;
  }
  if (input.status !== undefined) {
    if (input.status !== "active" && input.status !== "archived") return NextResponse.json({ error: "Invalid project status." }, { status: 400 });
    updates.status = input.status;
  }
  if (!Object.keys(updates).length) return NextResponse.json({ error: "No valid changes supplied." }, { status: 400 });

  const { data, error } = await supabase.from("projects").update(updates)
    .eq("id", projectId).select("id, organisation_id, name, description, status, created_at, updated_at").maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to update project." }, { status: error.code === "42501" ? 403 : 500 });
  if (!data) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ project: data });
}

export async function DELETE(_request: Request, context: Context) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Workspace services are not configured.", code: "CONFIGURATION_REQUIRED" }, { status: 503 });
  const { projectId } = await context.params;
  if (!isUuid(projectId)) return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data, error } = await supabase.from("projects").delete().eq("id", projectId).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to delete project." }, { status: error.code === "42501" ? 403 : 500 });
  if (!data) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
