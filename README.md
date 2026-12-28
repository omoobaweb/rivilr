# RIVILR

**Turn Data Into Decisions.**

RIVILR is an AI-powered data intelligence workspace connecting survey creation, response collection, data preparation, statistical analysis and natural-language visualisation.

## Current status

Phase 1 provides Firebase Authentication and Neon PostgreSQL-backed organisation/project workspaces. Phase 2 adds bounded CSV/XLSX ingestion, preview, dataset profiling and row exploration. The former dashboard prototype remains at /prototype and is a visual reference only.

## Setup

1. Configure Firebase web app settings and the server-only Firebase Admin service account.
2. Configure Neon DATABASE_URL.
3. Apply migrations in order: Phase 1 `neon/migrations/202612280001_phase1_identity_workspaces.sql`, then Phase 2 `neon/migrations/202612280002_phase2_datasets.sql`.
4. Copy `.env.example` to `.env.local` and configure the same variables in Vercel.
5. Run `npm install`, `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.

Never expose Firebase Admin credentials or DATABASE_URL to browser code or commit secrets.

## Documentation

- Product requirements: docs/RIVILR_PRD_v3.0.md
- Implementation phases: docs/IMPLEMENTATION_PHASES.md
- Phase 0 foundation: docs/phase-0/
- Phase 1 identity and workspaces: docs/phase-1/README.md
- Phase 2 datasets: docs/phase-2/README.md
