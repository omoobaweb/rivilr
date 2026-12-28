import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));

test("package exposes the required quality gates", async () => {
  const pkg = await readJson("../package.json");
  assert.equal(pkg.scripts.lint, "next lint");
  assert.equal(pkg.scripts.typecheck, "tsc --noEmit");
  assert.equal(pkg.scripts.test, "node --test");
  assert.equal(pkg.scripts.build, "next build");
  assert.ok(pkg.dependencies.firebase);
  assert.ok(pkg.dependencies["firebase-admin"]);
  assert.ok(pkg.dependencies["@neondatabase/serverless"]);
  assert.equal(pkg.dependencies["@supabase/supabase-js"], undefined);
});

test("CI runs every required quality gate", async () => {
  const workflow = await readFile(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  for (const command of ["npm run lint", "npm run typecheck", "npm test", "npm run build"]) {
    assert.ok(workflow.includes(command), "CI is missing: " + command);
  }
});

test("environment template contains Firebase and Neon placeholders, not credentials", async () => {
  const template = await readFile(new URL("../.env.example", import.meta.url), "utf8");
  for (const key of ["NEXT_PUBLIC_APP_URL", "DATABASE_URL", "GEMINI_API_KEY", "NEXT_PUBLIC_FIREBASE_API_KEY", "FIREBASE_PRIVATE_KEY"]) {
    assert.match(template, new RegExp("^" + key + "=.*$", "m"));
  }
  assert.doesNotMatch(template, /AIza[\w-]{20,}|sk-[\w-]{20,}/);
  assert.ok(!/^DATABASE_URL=.+$/m.test(template));
  assert.ok(!/^FIREBASE_PRIVATE_KEY=.+$/m.test(template));
  assert.ok(!/^GEMINI_API_KEY=.+$/m.test(template));
});

test("the product and implementation baselines are present", async () => {
  const prd = await readFile(new URL("../docs/RIVILR_PRD_v3.0.md", import.meta.url), "utf8");
  const phases = await readFile(new URL("../docs/IMPLEMENTATION_PHASES.md", import.meta.url), "utf8");
  assert.match(prd, /Final product definition/);
  assert.match(phases, /Phase 0 — Product decisions and technical foundation/);
});
