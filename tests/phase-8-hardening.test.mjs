import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
test("Phase 8 applies security headers and removes framework disclosure", async () => {
  const config = await read("../next.config.ts");
  for (const header of ["X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy", "Strict-Transport-Security", "same-origin-allow-popups"]) assert.ok(config.includes(header), "missing " + header);
  assert.match(config, /poweredByHeader: false/);
});
test("middleware assigns a fresh correlation ID on every request", async () => {
  const middleware = await read("../middleware.ts");
  assert.match(middleware, /randomUUID/);
  assert.match(middleware, /x-request-id/);
  assert.match(middleware, /NextResponse\.next/);
});
test("health endpoints distinguish liveness from database and Firebase readiness", async () => {
  const live = await read("../src/app/api/health/live/route.ts");
  const summary = await read("../src/app/api/health/route.ts");
  const ready = await read("../src/app/api/health/ready/route.ts");
  assert.match(live, /liveness/);
  assert.match(summary, /readiness/);
  assert.doesNotMatch(live, /getDb/);
  assert.match(ready, /api_rate_limits/);
  assert.match(ready, /migration_required/);
  assert.match(ready, /FIREBASE_PRIVATE_KEY/);
  assert.match(ready, /no-store/);
  assert.doesNotMatch(ready, /DATABASE_URL/);
});
test("rate limiting uses atomic shared PostgreSQL counters and HMAC keys", async () => {
  const helper = await read("../src/lib/security/rate-limit.ts");
  const migration = await read("../neon/migrations/202701010007_phase8_operational_security.sql");
  assert.match(helper, /createHmac/);
  assert.match(helper, /ON CONFLICT/);
  assert.match(helper, /request_count = api_rate_limits\.request_count \+ 1/);
  assert.match(migration, /primary key \(bucket_key, window_started_at\)/i);
  assert.match(migration, /expires_at/);
});
test("expensive and public request surfaces are rate limited", async () => {
  const paths = ["../src/app/api/datasets/[datasetId]/ai-analyst/route.ts", "../src/app/api/projects/[projectId]/datasets/route.ts", "../src/app/api/projects/[projectId]/datasets/preview/route.ts", "../src/app/api/public/surveys/[surveyId]/responses/route.ts"];
  const sources = await Promise.all(paths.map(read));
  for (const source of sources) assert.match(source, /enforceRateLimit/);
  assert.match(sources[0].split("export async function POST")[1], /limit:10,windowSeconds:60/);
  assert.match(sources[1], /limit: 5, windowSeconds: 600/);
  assert.match(sources[2], /limit: 10, windowSeconds: 600/);
  assert.match(sources[3], /limit:20,windowSeconds:600/);
});
test("phase 8 documents operational steps and explicitly outstanding launch gates", async () => {
  const guide = await read("../docs/phase-8/README.md");
  assert.match(guide, /202701010007_phase8_operational_security\.sql/);
  assert.match(guide, /backup and restore drills/);
  assert.match(guide, /not a completed independent security audit/);
  assert.match(guide, /Content Security Policy/);
});
