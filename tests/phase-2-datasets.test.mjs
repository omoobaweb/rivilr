import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseCsv, profileRecords } from "../src/lib/datasets/parser.mjs";

test("CSV parser supports quoted delimiters, escaped quotes and embedded newlines", () => {
  assert.deepEqual(parseCsv('name,notes\nAda,"works, well"\nLin,"said ""hello"""'), [
    ["name", "notes"], ["Ada", "works, well"], ["Lin", 'said "hello"']
  ]);
  assert.deepEqual(parseCsv('name;city\nAda;Lagos', ";"), [["name", "city"], ["Ada", "Lagos"]]);
  assert.deepEqual(parseCsv('name,notes\nAda,"first line\nsecond line"'), [["name", "notes"], ["Ada", "first line\nsecond line"]]);
});

test("profile reports missingness, uniqueness, numeric summaries and duplicate rows", () => {
  const profile = profileRecords(["age", "city"], [["20", "Lagos"], ["30", "Lagos"], ["", "Abuja"], ["20", "Lagos"]]);
  assert.equal(profile.rowCount, 4);
  assert.equal(profile.columnCount, 2);
  assert.equal(profile.missingCells, 1);
  assert.equal(profile.duplicateRows, 1);
  assert.equal(profile.columns[0].inferredType, "number");
  assert.equal(profile.columns[0].mean, 23.3333);
  assert.equal(profile.columns[1].topValues[0].value, "Lagos");
});

test("CSV parser rejects unclosed quoted fields", () => {
  assert.throws(() => parseCsv('name,notes\nAda,"not closed'), /unclosed quoted field/i);
});

test("Phase 2 schema and APIs preserve source data and verify membership", async () => {
  const migration = await readFile(new URL("../neon/migrations/202612280002_phase2_datasets.sql", import.meta.url), "utf8");
  for (const token of ["source_file bytea", "source_sha256", "dataset_versions", "dataset_columns", "dataset_rows", "row_data jsonb"]) {
    assert.ok(migration.includes(token), "Missing Phase 2 schema contract: " + token);
  }
  const upload = await readFile(new URL("../src/app/api/projects/[projectId]/datasets/route.ts", import.meta.url), "utf8");
  assert.match(upload, /getCurrentUser\(\)/);
  assert.match(upload, /org_memberships/);
  assert.match(upload, /createHash\("sha256"\)/);
  assert.match(upload, /MAX_UPLOAD_BYTES/);
  const rows = await readFile(new URL("../src/app/api/datasets/[datasetId]/rows/route.ts", import.meta.url), "utf8");
  assert.match(rows, /getCurrentUser\(\)/);
  assert.match(rows, /org_memberships/);
  assert.match(rows, /LIMIT \$\{pageSize\}/);
});
