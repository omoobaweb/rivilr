import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseProjectInput, isUuid } from "../src/lib/projects/validation.mjs";

test("project names are trimmed and bounded", () => {
  assert.deepEqual(parseProjectInput({ name: "  Survey  ", description: "  Notes " }), { ok: true, data: { name: "Survey", description: "Notes" } });
  assert.equal(parseProjectInput({ name: "x" }).ok, false);
  assert.equal(parseProjectInput({ name: "a".repeat(81) }).ok, false);
  assert.equal(parseProjectInput({ name: "Valid", description: "x".repeat(501) }).ok, false);
  assert.equal(parseProjectInput(null).ok, false);
});

test("project identifiers must be UUIDs", () => {
  assert.equal(isUuid("4e8f9e4b-9a2b-4bcb-8c33-4ad3d45a1234"), true);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(isUuid(null), false);
});

test("database migration enables RLS and tenant-scoped policies", async () => {
  const sql = await readFile(new URL("../supabase/migrations/202612280001_phase1_identity_workspaces.sql", import.meta.url), "utf8");
  for (const token of ["enable row level security", "auth.uid()", "org_memberships", "projects", "handle_new_user", "audit_events", "is_org_member"]) {
    assert.ok(sql.toLowerCase().includes(token.toLowerCase()), "Missing migration contract: " + token);
  }
  assert.match(sql, /create policy projects_delete_owner/);
  assert.match(sql, /grant update \(name,description,status\) on public.projects to authenticated/);
});

test("project API uses authenticated server-side Supabase client", async () => {
  const route = await readFile(new URL("../src/app/api/projects/route.ts", import.meta.url), "utf8");
  assert.match(route, /supabase\.auth\.getUser\(\)/);
  assert.match(route, /parseProjectInput/);
  assert.match(route, /organisation_id/);
});

test("middleware protects workspace and project API routes", async () => {
  const middleware = await readFile(new URL("../middleware.ts", import.meta.url), "utf8");
  assert.match(middleware, /workspace\/:path\*/);
  assert.match(middleware, /api\/projects\/:path\*/);
  assert.match(middleware, /supabase\.auth\.getUser\(\)/);
});
