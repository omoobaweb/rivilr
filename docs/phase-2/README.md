# Phase 2 — Dataset ingestion, profiling and exploration

**Status:** Implemented in code; apply the Phase 2 Neon migration before using dataset features with a live database.

## Delivered

- Project-scoped CSV and XLSX upload, validation and preview.
- CSV delimiter selection (comma, semicolon, tab, pipe), UTF-8/Windows-1252 decoding and configurable header row.
- XLSX worksheet selection by worksheet name and configurable header row.
- Original source file preservation in private PostgreSQL BYTEA storage, SHA-256 checksum and upload metadata.
- Versioned dataset records, stable column IDs, inferred types, per-column profile and persisted row values.
- Row/column counts, missingness, uniqueness, numeric min/mean/median/max, categorical top values and duplicate-row count.
- Dataset library, column profile cards and searchable, sortable, paginated row explorer.
- Firebase session and organisation-membership checks on project imports, dataset details and row queries.
- Audit event for successful imports.

## Database setup

Apply `neon/migrations/202612280002_phase2_datasets.sql` after the Phase 1 migration.

Original file bytes are stored in PostgreSQL for this bounded MVP path. This avoids introducing an unconfigured object-storage provider. The upload limit is 8 MB; parser limits are 25,000 data rows, 100 columns and 500,000 cells.

## Known boundaries

- Imports run synchronously in the request. A durable worker/queue for larger imports is deferred; the import-job table is reserved for that follow-up and the UI does not display fake background progress.
- Only CSV and XLSX are supported. XLS, XLSM, Google Sheets, PDF, images and database connectors are not supported.
- This phase creates the first dataset version. The schema supports version history and stable column IDs, but transformation/re-import version workflows are future work.
- Search scans stored row JSON; sort is lexical for stored display values. Numeric-aware sort and advanced filter builders are follow-up improvements.
- XLSX worksheet selection is entered by worksheet name; blank selects the first worksheet.
- Original file bytes are never returned by an API. No source-file download route is exposed.

## Verification

Parser/profile tests cover quoted CSV fields, delimiters, missingness, numeric summaries and duplicate rows. CI runs lint, TypeScript, tests and production build. Live database persistence and cross-tenant behaviour require the migration to be applied to a configured Neon database and tested end-to-end.
