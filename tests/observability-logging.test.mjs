import test from "node:test";
import assert from "node:assert/strict";
import { buildLogRecord, sanitizeRoute } from "../src/lib/observability/logger.mjs";

test("structured log records contain only allowlisted operational fields", () => {
  const record = buildLogRecord("info", "request.completed", {
    requestId: "req-123", method: "GET", route: "/api/projects/12345678901234567890123456789012?secret=x",
    status: 200, durationMs: 18, email: "person@example.com", authorization: "Bearer secret",
    message: "private body"
  }, new Date("2027-01-01T00:00:00.000Z"));
  assert.equal(record.timestamp, "2027-01-01T00:00:00.000Z");
  assert.equal(record.route, "/api/projects/[id]");
  assert.equal(record.status, 200);
  assert.equal("email" in record, false);
  assert.equal("authorization" in record, false);
  assert.equal("message" in record, false);
});

test("route sanitization removes query strings and opaque identifiers", () => {
  assert.equal(sanitizeRoute("/api/datasets/123e4567-e89b-12d3-a456-426614174000/rows?limit=10"),
    "/api/datasets/[id]/rows");
  assert.equal(sanitizeRoute("/api/investigations/abcdefghijklmnopqrstuvwx"), "/api/investigations/[id]");
});

test("unsafe values and excessive numeric values are bounded", () => {
  const record = buildLogRecord("error", "dependency.failed", {
    code: "db_error\npostgresql://user:password@host/db", status: 999999999, durationMs: -5
  });
  assert.equal(record.code.includes("\n"), false);
  assert.equal(record.code.includes("postgresql://"), false);
  assert.equal(record.status, 86400000);
  assert.equal(record.durationMs, 0);
});
