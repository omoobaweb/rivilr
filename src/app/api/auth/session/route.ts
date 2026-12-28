import { NextResponse } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";
import { getDb } from "@/lib/neon";
import { SESSION_COOKIE, getSessionDuration } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  let body: { idToken?: unknown };
  try { body = await request.json() as { idToken?: unknown }; }
  catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (typeof body.idToken !== "string" || !body.idToken) return NextResponse.json({ error: "A Firebase ID token is required." }, { status: 400 });

  let decoded: Awaited<ReturnType<ReturnType<typeof getFirebaseAdminAuth>["verifyIdToken"]>>;
  let sessionCookie: string;
  const expiresIn = getSessionDuration();
  try {
    const auth = getFirebaseAdminAuth();
    decoded = await auth.verifyIdToken(body.idToken, true);
    sessionCookie = await auth.createSessionCookie(body.idToken, { expiresIn });
  } catch {
    return NextResponse.json({ error: "The Firebase identity token is invalid or expired." }, { status: 401 });
  }

  try {
    const sql = getDb();
    const email = decoded.email ?? "";
    const displayName = (decoded.name || email.split("@")[0] || "Researcher").slice(0, 100);
    const slug = "firebase-" + decoded.uid;
    await sql`INSERT INTO users (id, email, full_name) VALUES (${decoded.uid}, ${email}, ${displayName}) ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, updated_at = now()`;
    await sql`INSERT INTO organisations (name, slug, created_by) SELECT ${displayName + "'s workspace"}, ${slug}, ${decoded.uid} WHERE NOT EXISTS (SELECT 1 FROM org_memberships WHERE user_id = ${decoded.uid} AND status = 'active') ON CONFLICT (slug) DO NOTHING`;
    await sql`INSERT INTO org_memberships (organisation_id, user_id, role, status) SELECT id, ${decoded.uid}, 'owner', 'active' FROM organisations WHERE slug = ${slug} ON CONFLICT (organisation_id, user_id) DO NOTHING`;
    const response = NextResponse.json({ success: true });
    response.cookies.set(SESSION_COOKIE, sessionCookie, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: Math.floor(expiresIn / 1000) });
    return response;
  } catch (cause) {
    console.error("Workspace provisioning failed:", cause instanceof Error ? cause.message : "unknown error");
    return NextResponse.json({ error: "Unable to connect to the RIVILR database. Check Neon configuration and migration status." }, { status: 503 });
  }
}