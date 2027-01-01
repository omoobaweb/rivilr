import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/lib/neon";
import { logEvent } from "@/lib/observability/logger.mjs";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const firebaseConfigured = Boolean(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);
  if (!isDatabaseConfigured()) {
    logEvent("error", "health.readiness_failed", { dependency: "database", code: "DATABASE_NOT_CONFIGURED", outcome: "not_ready" });
    return NextResponse.json({ status: "not_ready", checks: { database: "not_configured", firebaseAdmin: firebaseConfigured ? "configured" : "not_configured" } }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const rows = await getDb()`SELECT to_regclass('public.api_rate_limits') IS NOT NULL AS rate_limit_table`;
    const rateLimitReady = rows[0]?.rate_limit_table === true;
    const ready = firebaseConfigured && rateLimitReady;
    if (!ready) logEvent("warn", "health.readiness_failed", { dependency: !firebaseConfigured ? "firebase_admin" : "rate_limit_store", code: !firebaseConfigured ? "FIREBASE_ADMIN_NOT_CONFIGURED" : "RATE_LIMIT_MIGRATION_REQUIRED", outcome: "not_ready" });
    return NextResponse.json({ status: ready ? "ok" : "not_ready", checks: { database: "connected", rateLimitStore: rateLimitReady ? "ready" : "migration_required", firebaseAdmin: firebaseConfigured ? "configured" : "not_configured" } }, { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } });
  } catch {
    logEvent("error", "health.readiness_failed", { dependency: "database", code: "DATABASE_UNAVAILABLE", outcome: "not_ready" });
    return NextResponse.json({ status: "not_ready", checks: { database: "unavailable", firebaseAdmin: firebaseConfigured ? "configured" : "not_configured" } }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
