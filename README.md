# RIVILR

**Create. Collect. Analyse. Visualise.**  
**Turn Data Into Decisions.**

RIVILR is an AI-powered data intelligence workspace bringing together survey creation, response collection, data preparation, statistical analysis and natural-language visualisation.

## Current status

Phase 1 introduces Firebase Authentication and a Neon PostgreSQL-backed organisation/project workspace. Configure the Firebase web app, Firebase Admin service account and Neon database, then apply the Phase 1 SQL migration before live account and workspace flows can run. The former dashboard prototype is retained at /prototype and must not be treated as live data.

## Development

    npm install
    npm run dev

## Quality checks

    npm run lint
    npm run typecheck
    npm test
    npm run build

## Environment

Copy .env.example to .env.local. Configure the Firebase web app settings, server-only Firebase Admin service-account values and Neon DATABASE_URL. Never expose service-account credentials or the Neon connection string to browser code or commit secrets.

## Documentation

- Product requirements: docs/RIVILR_PRD_v3.0.md
- Implementation phases: docs/IMPLEMENTATION_PHASES.md
- Phase 0 foundation: docs/phase-0/
- Phase 1 identity and workspaces: docs/phase-1/README.md
