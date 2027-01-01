# Phase 9.2 — Backup and recovery

**Status:** Verification tooling and runbook delivered; a real operator-run Neon restore drill is still required. This is not evidence that production backups are enabled or recoverable.

## Scope

This phase adds local verification for PostgreSQL backup artifacts and a guarded restore command. It does not call Neon APIs, schedule backups, change retention or access production credentials. Neon backup/PITR availability and retention depend on the actual project plan and configuration; verify those in the Neon Console.

## Create a backup

Use a machine with PostgreSQL client utilities installed and access to the intended source database. Store the output in encrypted, access-controlled storage; never commit backup files or manifests containing connection details.

Custom format is recommended:

~~~bash
pg_dump --format=custom --no-owner --no-privileges --file=rivilr-YYYYMMDD-HHMM.dump "$DATABASE_URL"
~~~

For plain SQL, use pg_dump --format=plain --no-owner --no-privileges. Avoid placing connection URLs in shell history on shared systems; use a protected environment variable or secret manager.

## Verify the artifact

~~~bash
node scripts/backup/verify-postgres-backup.mjs --file rivilr-YYYYMMDD-HHMM.dump --format custom
~~~

The verifier requires pg_restore on PATH, checks that the archive listing can be read, and prints file size, SHA-256 and verification timestamp. Store the JSON output beside the backup in the same protected storage. A checksum proves artifact identity, not successful database recovery.

For plain SQL:

~~~bash
node scripts/backup/verify-postgres-backup.mjs --file rivilr-YYYYMMDD-HHMM.sql --format plain
~~~

The plain SQL check validates a recognisable pg_dump header and checksum; it does not parse or execute the SQL.

## Isolated restore drill

1. In Neon, create a **new disposable branch/database** from the appropriate point in time. Never select production as the restore target.
2. Ensure the target database name contains recovery, restore, drill, scratch or test. The guard requires the exact name to match RIVILR_RECOVERY_TARGET_NAME.
3. Confirm the target is a fresh, disposable database and contains no data that must be retained. The restore command does not drop existing objects; name conflicts can make the restore fail, so use a clean target.
4. Set these variables in a protected local shell; never commit them:
   - RIVILR_RECOVERY_TEST_DATABASE_URL: connection URL for the disposable target.
   - RIVILR_RECOVERY_TARGET_NAME: exact database name from that URL, including its safety marker.
   - RIVILR_CONFIRM_RECOVERY_TARGET=I_UNDERSTAND_THIS_REPLACES_THE_TARGET_DATABASE.
5. Run:

~~~bash
node scripts/backup/restore-drill.mjs --file rivilr-YYYYMMDD-HHMM.dump
~~~

The script rejects a target URL identical to DATABASE_URL, requires a PostgreSQL URL and a clearly labelled disposable database, checks the confirmation phrase, verifies the custom-format archive, then invokes pg_restore with --exit-on-error, --no-owner and --no-privileges. It does not drop the database or create a Neon branch. Keep the target isolated and do not point production traffic at it.

## Post-restore validation checklist

Record evidence for each item; do not mark the drill passed merely because pg_restore exited successfully.

- [ ] Record source backup timestamp, restore point and archive SHA-256.
- [ ] Record drill start/end in UTC and calculate elapsed restore time.
- [ ] Confirm expected migrations/tables exist (migrations 001–009 at this baseline).
- [ ] Check key constraints are present and validated.
- [ ] Compare row counts for users, organisations, memberships, projects, datasets, dataset versions/rows, analyses, surveys/responses, investigations and visualisations against a known source snapshot or approved baseline.
- [ ] Confirm representative dataset source bytes can be read and their stored SHA-256 matches.
- [ ] Run application smoke tests against the isolated environment using non-production Firebase/test identities.
- [ ] Run tenant-isolation tests against the restored disposable database.
- [ ] Record issues, measured RPO/RTO, operator and evidence location.
- [ ] Delete the disposable branch only after evidence is retained and the owner approves.

## Recovery decision and cutover

During an incident, preserve evidence and assess whether logical corruption or accidental deletion requires point-in-time recovery. Create a new Neon branch at the approved recovery point and validate it in isolation first. Do not overwrite the current production branch as the first recovery action. Cutover requires an authorised incident owner, approved recovery point, verified application compatibility, a maintenance/traffic plan, updated connection configuration and post-cutover smoke tests. Retain the original branch until the incident owner approves disposal.

## RPO/RTO and retention

The product owner and operator must agree RPO, RTO, retention and backup frequency based on the actual Neon plan, workload and legal obligations. No numerical target is assumed. Record Neon plan/branch settings and tested restore measurements in the drill record. Provider PITR is not a substitute for independent exports where requirements call for them.

## Drill record template

| Field | Value |
|---|---|
| Date / operator | |
| Application commit | |
| Neon project / source branch | |
| Recovery point (UTC) | |
| Backup file / SHA-256 | |
| Target branch / database | |
| Drill start / end (UTC) | |
| Restore duration | |
| Measured RPO / RTO | |
| Schema / migration validation | |
| Row-count / source-byte validation | |
| Application and tenant tests | |
| Result / issues / approver | |
