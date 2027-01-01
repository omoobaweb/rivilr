# RIVILR Implementation Phases

**Companion to:** [RIVILR PRD v3.0](./RIVILR_PRD_v3.0.md)  
**Purpose:** Deliver RIVILR in dependency-aware, testable increments.  
**Rule:** Do not begin a phase's dependent feature work until its entry conditions are met. A phase is complete only when its exit gate passes.

## Delivery model

- Build and verify one vertical slice at a time; avoid building screens that have no working service behind them.
- Keep the main branch releasable. Use short-lived feature branches and merge only after CI and acceptance checks pass.
- Every phase includes design, API, database, frontend, tests, documentation and operational states—not frontend-only mockups.
- Mark functionality as **implemented**, **beta**, **planned** or **unavailable** in product surfaces and release notes.
- Never use sample metrics or hardcoded analytical results as live customer data.
- Use the PRD's requirement IDs and maintain a traceability register for each task.

## Phase 0 — Product decisions and technical foundation

**Goal:** Resolve critical product decisions and establish a safe, maintainable application foundation.

### Work
1. Confirm primary launch customer segment, MVP statistical methods, survey branching scope, join scope, hosting/data region and initial pricing stance.
2. Audit the current repository and record what is real, mocked, incomplete or broken.
3. Agree architecture boundaries, repository conventions, environment configuration and deployment environments.
4. Establish CI for linting, type checking, unit tests and production builds.
5. Define design tokens and shared accessible components: cards, pills, buttons, forms, tables, dialogs, navigation and notifications.
6. Define identity, organisation, membership, project and resource ownership.
7. Create initial database schema and migration workflow.
8. Add structured logging, error conventions and feature-status conventions.

### Deliverables
- Approved architecture decision records and MVP scope.
- Repository audit and prioritised backlog.
- CI pipeline, environment template and deployment baseline.
- Shared UI foundation and initial database migrations.

### Exit gate
- Clean install and production build succeed.
- CI blocks merges on failing checks.
- Core data model and tenant ownership rules are reviewed.
- No unresolved decision blocks Phase 1.

## Phase 1 — Identity, organisations and project workspace

**Goal:** Make the application a real multi-user workspace with persistent projects.

### Work
1. Implement registration, login, logout, email verification and password reset.
2. Add Google sign-in only when OAuth credentials and callback configuration are available.
3. Implement organisation membership and owner/member permissions.
4. Enforce authorisation server-side for every project and resource operation.
5. Implement create, list, rename, archive and delete project workflows.
6. Build the dashboard with real recent projects and activity; remove fictional metrics.
7. Add loading, empty, error, permission-denied and responsive states.
8. Add audit events for authentication, membership and destructive actions.

### Deliverables
- Working authentication and protected application routes.
- Persistent project workspace and role checks.
- Tenant-isolation tests for project access.

### Exit gate
- Users can complete account and project journeys end-to-end.
- Cross-user and cross-organisation access tests pass.
- No project action relies only on client-side permission checks.

## Phase 2 — Dataset ingestion, profiling and exploration

**Goal:** Reliably turn supported files into inspectable, versioned datasets.

### Work
1. Implement secure CSV and XLSX upload with file validation and size limits.
2. Build preview and parsing choices: delimiter, encoding, worksheet and header row.
3. Persist original file metadata, checksum, dataset version and stable column IDs.
4. Implement type inference and schema inspection.
5. Add profiling: row/column counts, missingness, uniqueness, distributions and basic quality findings.
6. Build data table with search, sort, filter, pagination and column inspection.
7. Add derived dataset versioning and lineage foundations.
8. Implement asynchronous job status for imports that exceed synchronous limits.
9. Ensure exports and downloads are permission-checked.

### Deliverables
- CSV/XLSX ingestion pipeline.
- Dataset library, preview, profile and table.
- Import job status and error recovery.
- Dataset version and source lineage records.

### Exit gate
- Representative valid and invalid fixture files pass parser tests.
- Imported data persists after refresh and can be reopened.
- Original uploads remain unchanged.
- Tenant access, upload abuse and signed URL tests pass.

## Phase 3 — Deterministic statistical engine

**Goal:** Deliver trustworthy core statistics independent of the LLM.

### Work
1. Implement a typed analytical service and method registry.
2. Add descriptive statistics and categorical frequency tables.
3. Add crosstabs with explicit denominators and missing-data policy.
4. Implement the approved MVP inferential methods: selected t-tests, one-way ANOVA, Pearson/Spearman correlation and chi-square, subject to the agreed scope.
5. Validate input types, sample sufficiency and method eligibility.
6. Return assumptions, diagnostics, warnings, sample sizes, statistics, degrees of freedom, p-values, confidence intervals and effect sizes where applicable.
7. Persist analysis runs with dataset version, variables, filters, parameters, engine version and outputs.
8. Build structured result tables and plain-language method descriptions.
9. Verify numerical outputs against independent reference datasets and edge cases.

### Deliverables
- Deterministic analysis API and method catalogue.
- Persisted analysis history and reproducibility metadata.
- Statistical result tables and warnings.

### Exit gate
- Reference numerical tests pass within documented tolerances.
- Missing data, constant variables, invalid types, sparse categories and small samples are handled explicitly.
- Every result can be reproduced from saved inputs and method metadata.
- The AI layer is not used to calculate numerical values.

## Phase 4 — Survey Studio and response collection

**Goal:** Enable a complete supported survey lifecycle and convert responses into analysis-ready datasets.

### Work
1. Implement survey drafts, versioning and lifecycle states.
2. Build question editor for MVP types: text, number, single/multiple choice, dropdown, rating, Likert, yes/no and date.
3. Add required status, option editing, validation, duplication, ordering and deletion.
4. Build respondent preview and responsive public survey runtime.
5. Publish surveys using non-guessable public identifiers.
6. Validate submissions server-side; implement rate limits and duplicate/closed-survey protections.
7. Store responses against exact survey and question versions.
8. Build response list, filters, individual response view and export.
9. Convert responses into versioned datasets while preserving raw answers and lineage.
10. Add survey summary analytics with accurate denominators.

### Deliverables
- Survey builder, preview and publishing.
- Public response collection and response management.
- Survey-to-dataset conversion and basic survey analytics.

### Exit gate
- Respondents can complete and submit a survey on mobile and desktop.
- Required/optional, validation, closed-state and abuse tests pass.
- Responses remain linked to the survey version that collected them.
- Converted datasets can be analysed through Phase 3 services.

**Branching decision:** If simple conditional branching is approved for MVP, add it here with a deterministic rule evaluator and path-preview tests. Otherwise defer it and hide the non-functional logic interface.

## Phase 5 — AI Analyst and evidence-backed investigation

**Goal:** Let users ask questions naturally while keeping all calculations deterministic and traceable.

### Work
1. Implement project and dataset context resolution.
2. Define an allowlisted catalogue of analysis, profile, filter and chart tools.
3. Parse natural-language intent into validated structured plans.
4. Ask clarification questions for ambiguous variables, filters, populations or methods.
5. Execute approved tools through permission-scoped services.
6. Validate tool outputs and evidence before asking the LLM to explain them.
7. Persist conversation context, tool calls, analysis references and follow-up state.
8. Display method, dataset, variables, filters, sample size, warnings and result references.
9. Handle unsupported requests and failed operations without inventing answers.
10. Add prompt-injection and untrusted-upload-content tests.

### Deliverables
- Text-based AI Analyst.
- Structured tool orchestration and follow-up context.
- Evidence trace linking explanations to saved analysis results.

### Initial delivered slice
- Dataset-scoped, text-based AI Analyst with one-question investigations.
- Gemini planner maps requests to the existing Phase 3 deterministic method catalogue.
- Server-side schema/method validation and deterministic execution; LLM does not calculate statistics.
- Ambiguous requests can return a clarification.
- Explanations are grounded in a persisted evidence snapshot, dataset version, engine version and warnings.
- Organisation-scoped investigation history and audit events.

### Deferred within Phase 5
- Multi-turn conversation state and follow-up context.
- Broader profile/filter/chart tools, saved analysis references and chart tool orchestration.
- Explicit prompt-injection evaluation suite and deeper evidence validation.
- Streaming and durable asynchronous orchestration.

### Exit gate
- Supported prompts trigger the correct deterministic tool.
- Ambiguous prompts request clarification.
- Unsupported or failed analyses are reported honestly.
- Numerical claims in answers match persisted tool outputs.
- Tenant and prompt-injection tests pass.

## Phase 6 — Visualisation Studio and saved dashboards

**Goal:** Turn real dataset queries and analysis results into editable, reusable visualisations.

### Work
1. Implement chart specifications separate from rendered output.
2. Support MVP bar, line, pie/donut, scatter and table views.
3. Generate charts from typed natural-language requests through the AI tool catalogue.
4. Add manual editing for chart type, axes, grouping, aggregation, sorting, filters, labels and titles where applicable.
5. Store chart configuration, query definition, dataset version and result metadata.
6. Add save, rename, duplicate and delete chart workflows.
7. Mark charts stale when their source dataset version changes.
8. Add V1 dashboard composition only after chart persistence is stable.
9. Provide accessible chart summaries and table alternatives.

### Deliverables
- Functional chart generation and editing.
- Saved visualisation library.
- Source and filter trace for every chart.

### Exit gate
- Charts are generated from real query results, not hardcoded arrays.
- Editing changes the actual chart query/configuration.
- Saved charts reopen correctly and stale-source warnings work.
- Visualisation permission and accessibility checks pass.


### Phase 6 — Delivered initial vertical slice (2027-01-01)

- Dataset-scoped Visualisation Studio integrated into the dataset detail page.
- Supports bar, line, pie, scatter and table views using Recharts and actual imported dataset rows.
- Natural-language chart requests are planned by Gemini using the schema only, then validated and executed by deterministic server-side aggregation.
- Saved chart configurations can be edited and recalculated against the current dataset version.
- Server validates chart type, source columns and numeric aggregation rules; chart results are calculated from the selected immutable dataset version.
- Supports count, sum and average aggregations, bounded category output, bounded scatter points and table previews.
- Saves chart specification, computed result and dataset-version reference in PostgreSQL.
- Charts are organisation-scoped, auditable, deletable and marked stale when the dataset's current version changes.
- Adds dashboard composition by selecting saved charts and storing their order in a dataset-scoped dashboard.
- Dashboard and chart history load from persistent APIs; chart data is never hardcoded or generated by Gemini.
- Migration: `neon/migrations/202612290006_phase6_visualisations.sql`.

**Current limits:** synchronous computation for datasets up to 25,000 rows; chart category output is limited to 30 groups, scatter output to 500 points, and table previews to 100 rows. Initial dashboards are scoped to a single dataset. Cross-dataset dashboards, dashboard rename/delete, export and scheduled refresh are deferred.

**Operational requirement:** apply migration 006 after migrations 001–005 before using the Visualisation Studio.

## Phase 7 — Voice Analyst, reports and integrations

**Goal:** Extend the proven text and analysis workflows to speech and external sources.

### Work
1. Add speech-to-text with visible transcript and correction where practical.
2. Add text-to-speech, mute and interruption controls.
3. Reuse Phase 5 tool orchestration for spoken requests; do not create a separate analytical path.
4. Add voice status, permission and error states with keyboard/text alternatives.
5. Add report generation with methodology, findings, charts, limitations and evidence.
6. Add PDF/XLSX exports with labels, units and source context.
7. Integrate selected external sources (for example Google Sheets or approved databases/APIs) one connector at a time.
8. For each connector, define OAuth/scopes, sync behaviour, pagination, rate limits, schema mapping, lineage and revocation.
9. Add scheduled reports only after job reliability and usage controls are proven.

### Deliverables
- Voice input/output over existing analysis workflows.
- Evidence-backed reports and exports.
- First approved external connector(s).

### Exit gate
- Text and voice produce equivalent analytical results for supported requests.
- Users can interrupt speech and recover from denied microphone permissions.
- Reports are reproducible and export permissions are enforced.
- Connector syncs preserve lineage and do not silently overwrite source data.

### Phase 7 — Delivered initial vertical slice (2027-01-01)

- Browser speech-to-text with editable transcript, permission/error states and text fallback.
- Voice requests reuse the Phase 5 AI Analyst API and deterministic statistical engine.
- Browser speech output includes a stop/interruption control.
- Dataset report preview compiles saved analyses, investigations and visualisations for the current immutable dataset version.
- Excel workbook export includes Overview, Analyses, Investigations and Visualisations sheets.
- Print-to-PDF uses the browser print dialog; no server-side PDF generation is included.
- No database migration is required; existing migrations 001–006 must be applied.
- External connectors remain gated on provider selection and OAuth, credential, sync, lineage and revocation decisions.

**Current limits:** speech quality/support varies by browser; reports include up to 100 saved items per type. Scheduled reports, background jobs, multi-turn voice, native PDF generation and external connector sync are deferred.

## Phase 8 — Production hardening and controlled launch

**Goal:** Prove the platform is secure, reliable, observable and supportable before broad release.

### Work
1. Complete tenant-isolation and role-permission test suites across APIs, workers, exports and storage.
2. Perform security review of authentication, uploads, public surveys, AI tools and integrations.
3. Implement backup and restore drills, retention and deletion workflows.
4. Add monitoring, alerting, audit review and operational runbooks.
5. Load-test ingestion, analysis, survey submissions and AI orchestration.
6. Add usage metering and configurable quotas; enable billing only when pricing is approved.
7. Validate privacy notices, data-processing disclosures and applicable legal requirements.
8. Run usability and accessibility testing with representative users.
9. Conduct pilot onboarding, feedback collection and issue triage.
10. Prepare rollback and incident-response plans.

### Deliverables
- Production readiness report.
- Security, performance and recovery evidence.
- Pilot release and support runbooks.

### Exit gate
- Critical security issues are resolved.
- Restore drills and key load tests pass agreed targets.
- No P0/P1 defects remain in core journeys.
- Privacy, support, monitoring and rollback procedures are approved.

### Phase 8 — Delivered initial hardening slice (2027-01-01)

- Added global security headers (nosniff, frame denial, strict referrer policy, restricted browser capabilities, production HSTS) and retained the Firebase-compatible popup isolation policy.
- Added fresh per-request X-Request-Id correlation IDs through middleware.
- Added separate liveness and readiness endpoints; readiness checks Neon connectivity and Firebase Admin configuration.
- Added atomic PostgreSQL-backed, HMAC-keyed rate limits for AI Analyst (10/minute/user), dataset uploads (5/10 minutes/user), dataset previews (10/10 minutes/user), and public survey submissions (20/10 minutes/survey/IP).
- Added migration `neon/migrations/202701010007_phase8_operational_security.sql` and an operational setup guide.

**Launch gates still open:** independent security review, full tenant-isolation coverage, backups and restore drills, measured load tests, alerting/on-call, retention/deletion, legal/privacy review, accessibility validation, and incident/rollback exercises. This increment is not a production launch certification. A strict CSP and scheduled rate-limit bucket cleanup remain deferred.

## Phase 9.1 — Tenant isolation verification

**Goal:** Turn tenant-integrity controls into executable evidence before proceeding with broader production-readiness work.

### Delivered implementation slice

- Added an opt-in Neon integration test using a dedicated `RIVILR_TEST_DATABASE_URL`.
- The test creates isolated fixture users and organisations, then verifies that suspended membership does not satisfy the active-membership project query.
- The database must reject datasets and surveys that combine one organisation with another organisation's project.
- The database must reject analysis runs and survey responses whose tenant identifiers do not match their parent dataset or survey.
- Test fixtures are cleaned up in a `finally` block.
- The test is skipped by default when the dedicated test database variable is absent; CI does not need production credentials.
- Added an execution guide at `docs/phase-9/README.md`.

**Safety requirement:** Run the opt-in integration test only against a disposable/non-production Neon branch with migrations 001–009 applied. Never use the production connection string.

**Not yet proven:** This test does not exercise authenticated HTTP routes with Firebase identities, all role permutations, exports or public survey privacy. Phase 9.1 remains open until the database-backed test passes and the two-organisation HTTP suite is completed in a non-production environment.

## Recommended MVP release boundary

The first credible MVP should complete **Phases 0–6**, with scope kept deliberately narrow:

- Persistent accounts, projects and datasets.
- CSV/XLSX upload, profiling and exploration.
- Deterministic descriptive statistics, frequencies, crosstabs and the specifically approved inferential tests.
- A complete survey lifecycle for the supported question types.
- Text AI Analyst grounded in deterministic tools.
- Editable, saved core visualisations.

Voice, broad external integrations, advanced statistical modelling, complex joins, advanced dashboarding and scheduled agents should follow in later releases unless explicitly prioritised and resourced.

## Cross-phase Definition of Done

A feature is not complete until all applicable checks pass:

- Requirement ID and acceptance test are recorded.
- UI is connected to a real API/service and persistent data.
- Server-side validation and authorisation are enforced.
- Loading, empty, success, validation, failure and permission states are covered.
- Responsive and accessibility checks pass.
- Unit, integration and end-to-end tests pass.
- Logs and metrics are available for operationally important work.
- Documentation and environment configuration are updated.
- No mock data or fake success state remains in a production path.

## Dependency overview

```text
Phase 0: Decisions + foundation
  └── Phase 1: Identity + projects
       └── Phase 2: Data ingestion + exploration
            ├── Phase 3: Statistical engine ──┐
            └── Phase 4: Survey Studio ───────┤
                                               └── Phase 5: AI Analyst
                                                    └── Phase 6: Visualisation
                                                         └── Phase 7: Voice/reports/integrations
                                                              └── Phase 8: Production hardening
```

Phases 3 and 4 can proceed in parallel once Phase 2's dataset contracts are stable. Phase 5 depends on the stable analytical APIs from Phase 3 and the data/survey context from Phases 2 and 4. Phase 6 can start chart-spec design earlier, but production chart generation must use the real data and analysis services.


## Phase 9.2 — Backup and recovery

**Goal:** Establish repeatable backup-artifact verification and a safe, evidenced restore drill without risking the production database.

### Delivered implementation slice

- Added a PostgreSQL backup verifier for custom-format and plain SQL pg_dump artifacts. Custom archives are inspected with pg_restore --list; both formats receive a SHA-256 checksum, file size and verification timestamp.
- Added a guarded custom-format restore drill requiring a dedicated RIVILR_RECOVERY_TEST_DATABASE_URL, a clearly labelled disposable database name, and an explicit confirmation phrase.
- The restore command rejects a target identical to DATABASE_URL and uses pg_restore --exit-on-error --no-owner --no-privileges. It never creates branches, changes production configuration or drops the target database.
- Added automated unit tests and a Neon operator runbook covering isolated branch creation, post-restore schema/data/application checks, RPO/RTO evidence and controlled cutover.

**Not yet proven:** No production backup has been taken or inspected by this code, no Neon restore has been performed, and no backup retention or PITR setting is asserted. A successful artifact check is not a successful restore.

### Exit gate

- Confirm the actual Neon plan's backup/PITR settings and agree RPO/RTO/retention.
- Verify a recent backup artifact and retain its checksum manifest in protected storage.
- Restore it into a disposable Neon branch/database and complete the documented schema, row-count, source-byte, tenant-isolation and application smoke checks.
- Record measured RPO/RTO, operator, commit and evidence location; obtain recovery-owner approval.


## Phase 9.3 — Monitoring and incident response

**Goal:** Make production failures traceable while preventing customer content and secrets from leaking into operational logs.

### Delivered implementation slice

- Added a structured JSON logger with an explicit operational-field allowlist, value bounds, route normalization and credential/token redaction.
- Middleware emits API ingress events with request ID, method and sanitized route; it does not misrepresent downstream status or end-to-end duration. Health liveness probes are excluded from routine request logs.
- Readiness endpoint emits safe failure events for missing database configuration, Neon connectivity, rate-limit migration state and Firebase Admin configuration. Raw exception text and secrets are not logged.
- Added unit tests for field allowlisting, query removal, opaque ID normalization, secret redaction and numeric bounds.
- Added an operator runbook covering Vercel/Neon log inspection, alert policy, database/auth/AI/data-exposure/deployment incidents and acceptance checks.

**Not yet proven:** External alert delivery, alert thresholds, on-call ownership, log-drain retention/access controls and incident exercises require operator configuration and evidence. No monitoring provider credentials or webhook destination are hardcoded.

### Exit gate

- Configure alerts and prove a test alert reaches an accountable owner.
- Assign primary and backup incident owners and approved escalation channels.
- Verify production logs contain no tokens, cookies, connection strings, emails, request bodies or survey answers.
- Complete database-outage and failed-deployment tabletop exercises and record acknowledgement/recovery times.


## Phase 9.4 — Load and resilience testing

**Goal:** Establish safe, repeatable baseline measurements without exposing production systems or customer data.

### Delivered implementation slice

- Added a bounded, read-only health smoke harness for liveness and readiness endpoints, reporting p50/p95/max latency, status counts and failures.
- Blocks the known production hostname and requires localhost, a recognisable non-production hostname or an exact host allowlist.
- Limits requests, concurrency and timeout; sends GET only and does not authenticate or mutate business data.
- Added automated tests for target safety, bounds, latency summaries and read-only request behaviour.
- Added a runbook describing staging execution, evidence capture and the remaining representative workload/dependency-degradation tests.

**Not yet proven:** No staging test was run by this change. It does not establish capacity for uploads, analysis, surveys, AI or visualisations, nor does it set production SLOs.

### Exit gate

- Run the harness against a dedicated staging deployment and retain its report with commit/deployment identifiers.
- Run representative authenticated workloads on disposable data and a disposable Neon branch.
- Exercise dependency degradation and recovery without production impact or data corruption.
- Agree measured concurrency, latency/error budgets, quotas and alert thresholds before pilot expansion.
