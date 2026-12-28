# RIVILR — Architecture baseline

**Status:** Selected implementation baseline for Phase 1 and subsequent product phases.  
**Companion:** [PRD v3.0](../RIVILR_PRD_v3.0.md)

## 1. System boundaries

| Component | Responsibility | Selected technology |
|---|---|---|
| Web application | Accessible UI, workspace navigation, survey builder, dataset views and chart rendering | Next.js, React, TypeScript |
| Identity | User sign-in, Google identity, password recovery and token issuance | Firebase Authentication |
| Server identity verification | Verify Firebase tokens and issue HTTP-only session cookies | Firebase Admin SDK |
| Application API | Authentication context, project/resource APIs, validation and orchestration | Next.js server routes |
| Analytical service | Parsing, profiling and deterministic statistical computation | Python, FastAPI, Pandas/Polars, NumPy, SciPy and statsmodels |
| System of record | Users, organisations, memberships, projects, dataset metadata, survey versions, analyses and audit events | Neon PostgreSQL |
| Source-file storage | Private uploaded files and generated exports | S3-compatible object storage (provider to be selected) |
| Background processing | Long-running imports, analyses and exports | Durable queue + worker only when required; provider not selected |
| AI orchestration | Intent parsing, clarification and evidence-backed explanations through allowlisted tools | Provider adapter with structured tool schemas |

The frontend must not become the authority for identity, permissions, persisted data or statistical results. Firebase is the identity provider; Neon PostgreSQL is the application system of record.

## 2. Data flow

1. A user authenticates with Firebase Authentication.
2. The browser exchanges its Firebase ID token for a short-lived HTTP-only session cookie.
3. The server verifies the session with Firebase Admin and resolves organisation membership in Neon.
4. Uploads are validated, stored privately and registered as immutable source assets.
5. An ingestion service creates a versioned dataset and profile.
6. Statistical requests are validated and executed by deterministic analytical methods.
7. The system persists method, input dataset version, variables, filters, parameters, diagnostics and results.
8. The AI layer may select an allowlisted tool and explain validated outputs; it cannot invent or calculate authoritative statistics.
9. Visualisations consume typed query/result data and retain source dataset/analysis references.

## 3. Tenant and resource ownership

- Organisation is the tenant boundary.
- Every organisation-owned resource has a required organisation ID or an unambiguous parent chain with enforced tenant checks.
- Every server access path verifies the Firebase session and checks active organisation membership in PostgreSQL.
- Client-provided organisation IDs are hints, never proof of access.
- Database credentials remain server-only; browser code never connects directly to Neon.
- Background jobs carry tenant and actor context and re-check authorisation before accessing resources.
- Exports and signed object-storage URLs are permission-checked and short-lived.
- Cross-tenant access tests are mandatory before Phase 1 is complete.

## 4. API and service conventions

- Version external APIs under /api/v1 when persistent endpoints are introduced.
- Validate request and response payloads with explicit schemas.
- Use stable resource IDs; never rely on display names as identifiers.
- Return structured errors with a stable code, safe message, request ID and optional field details.
- Paginate lists and bound preview/result sizes.
- Use idempotency keys for retryable operations where duplicates would be harmful.
- Long-running work returns a job ID and exposes queued/running/succeeded/failed/cancelled states.
- Store timestamps in UTC; render with the user's selected timezone.

## 5. Database and migration conventions

- Neon PostgreSQL is the source of truth for application data.
- Use versioned, forward-only SQL migrations committed with the code that depends on them.
- Add foreign keys, unique constraints and indexes intentionally; avoid unbounded JSON as a substitute for relational integrity.
- Preserve raw uploads and create new dataset versions for transformations.
- Store stable dataset-column identifiers separately from mutable display labels.
- Do not silently mutate respondent answers or original source files.
- Migration CI should test both a clean database and upgrade from the previous schema.

## 6. AI safety and analytical correctness

- Model credentials are server-only.
- AI tools are allowlisted, schema-validated and permission-scoped.
- Uploaded files, cells and respondent answers are untrusted data, never system instructions.
- Tool output is validated before it is passed to a model for explanation.
- Numerical outputs are produced by deterministic services and persisted with provenance.
- Unsupported requests and failed methods return explicit states rather than fabricated answers.
- No arbitrary code execution, unrestricted SQL or direct model access to database credentials.

## 7. Operational conventions

- Use structured JSON logs with timestamp, severity, service, request/job ID and safe context fields.
- Do not log secrets, access tokens, raw uploaded content or unnecessary personal data.
- Standard error states: validation, unauthorised, forbidden, not found, conflict, rate limited, unavailable and internal error.
- Health checks should distinguish process health from database/storage/provider dependency health.
- Secrets are configured in deployment environments, never committed.
- Add a queue only when job duration, retryability or throughput justifies its operational cost.

## 8. Environment contract

See the root .env.example. It contains names and empty placeholders only. Firebase service-account credentials, the Neon connection string and GEMINI_API_KEY are server-only secrets and must never be exposed through NEXT_PUBLIC variables.
