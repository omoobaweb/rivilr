import "server-only";
import { createHmac } from "node:crypto";
import { getDb } from "@/lib/neon";
type RateLimitOptions = { scope: string; identifier: string; limit: number; windowSeconds: number };
type RateLimitResult = { allowed: boolean; limit: number; remaining: number; retryAfterSeconds: number };
export async function enforceRateLimit(options: RateLimitOptions): Promise<RateLimitResult> {
  const { scope, identifier, limit, windowSeconds } = options;
  if (!scope || !identifier || !Number.isInteger(limit) || limit < 1 || !Number.isInteger(windowSeconds) || windowSeconds < 1) throw new Error("Invalid rate-limit policy.");
  const secret = process.env.IP_HASH_SECRET;
  if (process.env.NODE_ENV === "production" && !secret) throw new Error("Rate limiting is not configured. Set IP_HASH_SECRET.");
  const key = createHmac("sha256", secret || "rivilr-local-rate-limit").update(scope + ":" + identifier).digest("hex");
  const sql = getDb();
  const rows = await sql`INSERT INTO api_rate_limits (bucket_key, window_started_at, request_count, expires_at)
    VALUES (${key}, to_timestamp(floor(extract(epoch FROM now()) / ${windowSeconds}) * ${windowSeconds}), 1, now() + make_interval(secs => ${windowSeconds * 2}))
    ON CONFLICT (bucket_key, window_started_at)
    DO UPDATE SET request_count = api_rate_limits.request_count + 1, expires_at = EXCLUDED.expires_at
    RETURNING request_count, window_started_at`;
  const count = Number(rows[0]?.request_count ?? limit + 1);
  const started = new Date(String(rows[0]?.window_started_at ?? new Date().toISOString())).getTime();
  const retryAfterSeconds = Math.max(1, Math.ceil((started + windowSeconds * 1000 - Date.now()) / 1000));
  return { allowed: count <= limit, limit, remaining: Math.max(0, limit - count), retryAfterSeconds };
}
