#!/usr/bin/env node
import { createHash } from "node:crypto";
import { createReadStream, promises as fs } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (!argv[i].startsWith("--")) throw new Error("Unexpected argument: " + argv[i]);
    const key = argv[i].slice(2);
    if (key === "help") { args.help = true; continue; }
    if (!argv[i + 1] || argv[i + 1].startsWith("--")) throw new Error("Missing value for --" + key);
    if (Object.hasOwn(args, key)) throw new Error("Duplicate option: --" + key);
    args[key] = argv[++i];
  }
  return args;
}
export function validateBackupFormat(format) {
  if (!["custom", "plain"].includes(format)) throw new Error("Format must be custom or plain.");
  return format;
}
export function validateBackupPath(file) {
  if (!file || typeof file !== "string" || file.includes("\0")) throw new Error("A valid backup file path is required.");
  return path.resolve(file);
}
export function inspectCustomArchive(file, runner = spawnSync) {
  const result = runner("pg_restore", ["--list", file], { encoding: "utf8", windowsHide: true });
  if (result.error) throw new Error("Could not run pg_restore: " + result.error.message);
  if (result.status !== 0) throw new Error((result.stderr || "pg_restore rejected the archive.").trim());
  if (!/; Archive created at /i.test(result.stdout || "")) throw new Error("The file is not a readable PostgreSQL custom-format archive.");
  return { archiveEntries: (result.stdout.match(/^\s*\d+;\s/gm) || []).length };
}
export async function sha256File(file) {
  const hash = createHash("sha256");
  await new Promise((resolve, reject) => {
    const stream = createReadStream(file);
    stream.on("data", chunk => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", resolve);
  });
  return hash.digest("hex");
}
export async function verifyBackup({ file, format, runner = spawnSync }) {
  const absolutePath = validateBackupPath(file);
  const selectedFormat = validateBackupFormat(format);
  const stat = await fs.stat(absolutePath);
  if (!stat.isFile() || stat.size === 0) throw new Error("Backup must be a non-empty regular file.");
  let inspection = {};
  if (selectedFormat === "custom") inspection = inspectCustomArchive(absolutePath, runner);
  else {
    const handle = await fs.open(absolutePath, "r");
    try {
      const buffer = Buffer.alloc(Math.min(stat.size, 8192));
      const read = await handle.read(buffer, 0, buffer.length, 0);
      const header = buffer.subarray(0, read.bytesRead).toString("utf8");
      if (!header.startsWith("-- PostgreSQL database dump") && !header.startsWith("\\\\restrict ")) {
        throw new Error("Plain SQL file does not have a recognised pg_dump header.");
      }
    } finally { await handle.close(); }
  }
  return { format: selectedFormat, file: path.basename(absolutePath), sizeBytes: stat.size,
    sha256: await sha256File(absolutePath), verifiedAt: new Date().toISOString(), ...inspection };
}
async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { process.stdout.write("Usage: node scripts/backup/verify-postgres-backup.mjs --file <path> --format custom|plain\n"); return; }
  const result = await verifyBackup(args);
  process.stdout.write(JSON.stringify({ status: "verified", ...result }, null, 2) + "\n");
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => { process.stderr.write("Backup verification failed: " + error.message + "\n"); process.exitCode = 1; });
}
