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

test("Neon migration defines Firebase-linked tenant and project tables", async () => {
  const sql = await readFile(new URL("../neon/migrations/202612280001_phase1_identity_workspaces.sql", import.meta.url), "utf8");
  for (const token of ["create table if not exists public.users", "organisations", "org_memberships", "projects", "audit_events", "created_by text not null references public.users(id)"]) {
    assert.ok(sql.toLowerCase().includes(token.toLowerCase()), "Missing migration contract: " + token);
  }
  assert.match(sql, /create index if not exists projects_org_updated_idx/);
});

test("project API uses verified Firebase session and membership-scoped SQL", async () => {
  const route = await readFile(new URL("../src/app/api/projects/route.ts", import.meta.url), "utf8");
  assert.match(route, /getCurrentUser\(\)/);
  assert.match(route, /JOIN org_memberships/);
  assert.match(route, /parseProjectInput/);
  assert.match(route, /organisation_id/);
});

test("middleware protects workspace and project API routes", async () => {
  const middleware = await readFile(new URL("../middleware.ts", import.meta.url), "utf8");
  assert.match(middleware, /workspace\/:path\*/);
  assert.match(middleware, /api\/projects\/:path\*/);
  assert.match(middleware, /SESSION_COOKIE/);
});

test("Firebase session endpoint provisions an organisation and issues an HTTP-only cookie", async () => {
  const route = await readFile(new URL("../src/app/api/auth/session/route.ts", import.meta.url), "utf8");
  assert.match(route, /verifyIdToken/);
  assert.match(route, /createSessionCookie/);
  assert.match(route, /httpOnly: true/);
  assert.match(route, /org_memberships/);
});
