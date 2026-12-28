# RIVILR

**Create. Collect. Analyse. Visualise.**  
**Turn Data Into Decisions.**

RIVILR is an AI-powered data intelligence workspace bringing together survey creation, response collection, data preparation, statistical analysis and natural-language visualisation.

## Current status

Phase 1 introduces Supabase-backed authentication and a persistent organisation/project workspace. The first-time setup screen appears until the Supabase public URL/key and database migration are configured. The former dashboard prototype is retained at /prototype and must not be treated as live data.

## Development

    npm install
    npm run dev

## Quality checks

    npm run lint
    npm run typecheck
    npm test
    npm run build

## Environment

Copy .env.example to .env.local. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from your Supabase project. Never expose a service-role key to browser code or commit credentials.

## Documentation

- Product requirements: docs/RIVILR_PRD_v3.0.md
- Implementation phases: docs/IMPLEMENTATION_PHASES.md
- Phase 0 foundation: docs/phase-0/
- Phase 1 identity and workspaces: docs/phase-1/README.md
