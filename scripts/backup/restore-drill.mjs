#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs, validateBackupPath, verifyBackup } from "./verify-postgres-backup.mjs";

export function validateRecoveryTarget({ targetUrl, productionUrl, targetName, confirmation }) {
  if (!targetUrl) throw new Error("RIVILR_RECOVERY_TEST_DATABASE_URL is required.");
  if (productionUrl) {
    try {
      const production = new URL(productionUrl);
      const candidate = new URL(targetUrl);
      if (production.hostname === candidate.hostname && production.pathname === candidate.pathname) {
        throw new Error("Recovery target must not point to the same host and database as DATABASE_URL.");
      }
    } catch (error) {
      if (error.message.startsWith("Recovery target must not")) throw error;
    }
  }
  if (!targetName || !/(^|[_-])(recovery|restore|drill|scratch|test)([_-]|$)/i.test(targetName)) throw new Error("Target name must identify a disposable recovery/restore/drill/scratch/test database.");
  let parsed;
  try { parsed = new URL(targetUrl); } catch { throw new Error("Recovery target must be a valid PostgreSQL URL."); }
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) throw new Error("Recovery target must use PostgreSQL.");
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (!databaseName || databaseName !== targetName) throw new Error("Target name must exactly match the database name in the URL.");
  if (confirmation !== "I_UNDERSTAND_THIS_REPLACES_THE_TARGET_DATABASE") throw new Error("Set RIVILR_CONFIRM_RECOVERY_TARGET to the exact confirmation phrase.");
  return { host: parsed.hostname, databaseName };
}
export function restoreArchive({ file, targetUrl, runner = spawnSync }) {
  let parsed;
  try { parsed = new URL(targetUrl); } catch { throw new Error("Recovery target must be a valid PostgreSQL URL."); }
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) throw new Error("Recovery target must use PostgreSQL.");
  const sslMode = parsed.searchParams.get("sslmode");
  const env = {
    ...process.env,
    PGHOST: parsed.hostname,
    PGPORT: parsed.port || "5432",
    PGUSER: decodeURIComponent(parsed.username),
    PGPASSWORD: decodeURIComponent(parsed.password),
    PGDATABASE: decodeURIComponent(parsed.pathname.replace(/^\\//, "")),
    ...(sslMode ? { PGSSLMODE: sslMode } : {})
  };
  const result = runner("pg_restore", ["--verbose", "--exit-on-error", "--no-owner", "--no-privileges", "--dbname", env.PGDATABASE, file],
    { encoding: "utf8", windowsHide: true, stdio: "inherit", env });
  if (result.error) throw new Error("Could not run pg_restore: " + result.error.message);
  if (result.status !== 0) throw new Error("pg_restore failed with exit code " + result.status + ".");
}
async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { process.stdout.write("Set RIVILR_RECOVERY_TEST_DATABASE_URL, RIVILR_RECOVERY_TARGET_NAME and RIVILR_CONFIRM_RECOVERY_TARGET, then pass --file <custom-format.dump>.\n"); return; }
  const target = validateRecoveryTarget({
    targetUrl: process.env.RIVILR_RECOVERY_TEST_DATABASE_URL, productionUrl: process.env.DATABASE_URL,
    targetName: process.env.RIVILR_RECOVERY_TARGET_NAME, confirmation: process.env.RIVILR_CONFIRM_RECOVERY_TARGET
  });
  const file = validateBackupPath(args.file);
  await verifyBackup({ file, format: "custom" });
  process.stdout.write("Restoring verified archive to isolated target " + target.databaseName + " on " + target.host + ".\n");
  restoreArchive({ file, targetUrl: process.env.RIVILR_RECOVERY_TEST_DATABASE_URL });
  process.stdout.write("Restore command completed. Complete the documented schema, row-count and application smoke checks before recording the drill as passed.\n");
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => { process.stderr.write("Recovery drill stopped: " + error.message + "\n"); process.exitCode = 1; });
}
