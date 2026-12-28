# RIVILR

**Create. Collect. Analyse. Visualise.**  
**Turn Data Into Decisions.**

RIVILR is an AI-powered data intelligence workspace bringing together survey creation, response collection, data preparation, statistical analysis and natural-language visualisation.

## Current repository status

The current application is an early UI prototype, not a production-ready data platform. It includes a responsive dashboard shell, browser-session CSV preview, local descriptive summaries, a static response chart and a simulated AI interaction. Authentication, persistent projects, Excel ingestion, survey publishing, inferential statistics and model-backed analysis are not yet implemented.

See the Phase 0 repository audit for the feature-by-feature status.

## Development

    npm install
    npm run dev

## Quality checks

    npm run lint
    npm run typecheck
    npm test
    npm run build

GitHub Actions runs all four checks for pushes to main and phase-* branches and for pull requests targeting main.

## Environment

Copy the environment example to .env.local when configuring local development. Never commit real secrets. See the Phase 0 architecture baseline for environment and service-boundary rules.

## Documentation

- [Product Requirements Document](./docs/RIVILR_PRD_v3.0.md)
- [Implementation phases](./docs/IMPLEMENTATION_PHASES.md)
- [Phase 0 decisions](./docs/phase-0/DECISIONS.md)
- [Phase 0 architecture](./docs/phase-0/ARCHITECTURE.md)
- [Phase 0 repository audit](./docs/phase-0/REPOSITORY_AUDIT.md)
- [Phase 0 data model](./docs/phase-0/DATA_MODEL.md)
- [Phase 0 design system](./docs/phase-0/DESIGN_SYSTEM.md)
- [Phase 0 completion checklist](./docs/phase-0/PHASE_0_CHECKLIST.md)

## Roadmap

Follow the phase exit gates in the implementation plan. Do not mark a capability complete until connected to real services, persisted where required, and covered by acceptance tests.
