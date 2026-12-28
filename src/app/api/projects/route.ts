import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isUuid, parseProjectInput } from "@/lib/projects/validation";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Workspace services are not configured.", code: "CONFIGURATION_REQUIRED" }, { status: 503 });
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const organisationId = new URL(request.url).searchParams.get("organisation_id");
  if (!isUuid(organisationId)) return NextResponse.json({ error: "A valid organisation is required." }, { status: 400 });

  const { data, error } = await supabase.from("projects")
    .select("id, organisation_id, name, description, status, created_at, updated_at")
    .eq("organisation_id", organisationId)
    .order("updated_at", { ascending: false });

  if (error) return NextResponse.json({ error: "Unable to load projects.", code: "PROJECT_QUERY_FAILED" }, { status: 500 });
  return NextResponse.json({ projects: data ?? [] });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Workspace services are not configured.", code: "CONFIGURATION_REQUIRED" }, { status: 503 });
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const parsed = parseProjectInput(body);
  const organisationId = body && typeof body === "object" && "organisation_id" in body
    ? (body as { organisation_id?: unknown }).organisation_id : null;
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  if (!isUuid(organisationId)) return NextResponse.json({ error: "A valid organisation is required." }, { status: 400 });

  const { data, error } = await supabase.from("projects").insert({
    organisation_id: organisationId,
    name: parsed.data.name,
    description: parsed.data.description,
    created_by: user.id,
  }).select("id, organisation_id, name, description, status, created_at, updated_at").single();

  if (error) {
    const status = error.code === "42501" ? 403 : 500;
    return NextResponse.json({ error: status === 403 ? "You do not have permission to create projects in this organisation." : "Unable to create project." }, { status });
  }
  return NextResponse.json({ project: data }, { status: 201 });
}
