import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/lib/neon";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const firebaseConfigured = Boolean(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);
  if (!isDatabaseConfigured()) return NextResponse.json({ status: "not_ready", checks: { database: "not_configured", firebaseAdmin: firebaseConfigured ? "configured" : "not_configured" } }, { status: 503, headers: { "Cache-Control": "no-store" } });
  try {
    const rows = await getDb()`SELECT to_regclass('public.api_rate_limits') IS NOT NULL AS rate_limit_table`;
    const rateLimitReady = rows[0]?.rate_limit_table === true;
    const ready = firebaseConfigured && rateLimitReady;
    return NextResponse.json({ status: ready ? "ok" : "not_ready", checks: { database: "connected", rateLimitStore: rateLimitReady ? "ready" : "migration_required", firebaseAdmin: firebaseConfigured ? "configured" : "not_configured" } }, { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ status: "not_ready", checks: { database: "unavailable", firebaseAdmin: firebaseConfigured ? "configured" : "not_configured" } }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
