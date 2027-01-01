import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseArgs, validateBackupFormat, validateBackupPath, verifyBackup } from "../scripts/backup/verify-postgres-backup.mjs";
import { validateRecoveryTarget, restoreArchive } from "../scripts/backup/restore-drill.mjs";

test("backup CLI validates required arguments and formats", () => {
  assert.deepEqual(parseArgs(["--file", "backup.dump", "--format", "custom"]), { file: "backup.dump", format: "custom" });
  assert.throws(() => parseArgs(["backup.dump"]), /Unexpected argument/);
  assert.throws(() => validateBackupFormat("gzip"), /Format must be custom or plain/);
  assert.throws(() => validateBackupPath(""), /valid backup file path/);
});
test("custom archive verification checks listing and computes SHA-256", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "rivilr-backup-"));
  const file = path.join(dir, "snapshot.dump");
  try {
    await writeFile(file, "archive bytes");
    const result = await verifyBackup({ file, format: "custom",
      runner: () => ({ status: 0, stdout: "; Archive created at 2027-01-01\n1; 1259 123 TABLE public users postgres\n", stderr: "" }) });
    assert.equal(result.sizeBytes, 13);
    assert.match(result.sha256, /^[a-f0-9]{64}$/);
    assert.equal(result.archiveEntries, 1);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
test("empty and invalid archives are rejected", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "rivilr-backup-"));
  const file = path.join(dir, "empty.dump");
  try {
    await writeFile(file, "");
    await assert.rejects(verifyBackup({ file, format: "custom" }), /non-empty/);
    await writeFile(file, "bad archive");
    await assert.rejects(verifyBackup({ file, format: "custom", runner: () => ({ status: 1, stdout: "", stderr: "invalid archive" }) }), /invalid archive/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
test("restore guard rejects production and unsafe targets", () => {
  const base = { targetUrl: "postgresql://user:pass@ep-example.neon.tech/recovery_drill?sslmode=require",
    productionUrl: "postgresql://user:pass@ep-prod.neon.tech/neondb?sslmode=require", targetName: "recovery_drill",
    confirmation: "I_UNDERSTAND_THIS_REPLACES_THE_TARGET_DATABASE" };
  assert.equal(validateRecoveryTarget(base).databaseName, "recovery_drill");
  assert.throws(() => validateRecoveryTarget({ ...base, targetUrl: base.productionUrl, targetName: "neondb" }), /same host and database/);
  assert.throws(() => validateRecoveryTarget({ ...base, targetName: "neondb" }), /disposable/);
  assert.throws(() => validateRecoveryTarget({ ...base, targetUrl: "postgresql://other:pw@ep-prod.neon.tech/neondb", targetName: "recovery_drill" }), /same host and database/);
  assert.throws(() => validateRecoveryTarget({ ...base, confirmation: "" }), /exact confirmation phrase/);
});
test("restore invokes pg_restore with fail-fast and ownership-safe flags", () => {
  let invoked;
  restoreArchive({ file: "/tmp/backup.dump", targetUrl: "postgresql://restore_user:secret@db.example.test:5433/recovery_drill?sslmode=require",
    runner: (command, args, options) => { invoked = { command, args, options }; return { status: 0 }; } });
  assert.equal(invoked.command, "pg_restore");
  for (const flag of ["--exit-on-error", "--no-owner", "--no-privileges"]) assert.ok(invoked.args.includes(flag));
  assert.ok(!invoked.args.some(value => value.includes("secret") || value.includes("restore_user")));
  assert.equal(invoked.options.env.PGUSER, "restore_user");
  assert.equal(invoked.options.env.PGPASSWORD, "secret");
  assert.equal(invoked.options.env.PGHOST, "db.example.test");
  assert.equal(invoked.options.env.PGPORT, "5433");
  assert.equal(invoked.options.env.PGSSLMODE, "require");
});
