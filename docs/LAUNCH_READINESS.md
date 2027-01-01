# RIVILR — Launch-readiness assessment and execution gates

**Status:** Active evidence register; tenant-integrity migrations have reportedly been applied by the operator, but database-backed and authenticated runtime verification is still outstanding. An opt-in Neon integration test has been added.  
**Baseline:** Phase 8 merged; this document does not certify production readiness.  
**Purpose:** Turn the remaining Phase 8 launch gates into verifiable work with explicit owners, evidence and release criteria.

## Current baseline

Phase 8 introduced security headers, request correlation IDs, health endpoints and shared PostgreSQL-backed rate limits. The following are not proven by that implementation alone:

- Full tenant isolation across every API, database query, export and public resource. Migrations 008–009 add database-level integrity constraints, but they do not prove runtime authorisation. An opt-in Neon integration test now checks selected cross-tenant writes and the active-membership predicate; authenticated HTTP end-to-end coverage remains open.
- Independent security assessment and remediation of findings.
- Backup integrity and successful restore to a separate target. Phase 9.2 adds local artifact verification and a guarded restore-drill command; an operator-run Neon restore and measured recovery evidence remain outstanding.
- Production monitoring, actionable alerts and incident ownership.
- Capacity under representative concurrent workloads.
- Data retention, deletion and export behaviour.
- Privacy/legal review and user-facing disclosures.
- Accessibility validation with assistive technology.
- Tested rollback and incident-response procedures.

Do not describe RIVILR as production-ready until the critical gates below have evidence.

## Priority 0 — Protect customer data

### 1. Tenant-isolation verification

**Scope:** Projects, datasets, dataset versions, source files, analyses, AI investigations, visualisations, dashboards, surveys, responses, exports and health/operational endpoints.

**Required work**
- Inventory every route and server action that reads or mutates tenant-owned resources.
- Trace ownership from authenticated Firebase identity through organisation membership to each database query.
- Verify that IDs supplied by clients cannot be used to access another organisation's resource.
- Review joins, nested resources, bulk operations, export paths and not-found/error behaviour for information leaks.
- Add negative integration tests using two organisations and multiple roles (owner/member). A first contract-test slice checks route membership guards; it is not a substitute for database-backed integration tests.
- Apply migration 008 after migrations 001–007 to enforce organisation/project/dataset/survey ownership relationships and same-dataset dashboard items. Review any preflight mismatch rather than bypassing it.
- Verify public survey endpoints expose only the published survey fields and never private response or workspace data.

**Acceptance evidence**
- A route/resource matrix with each operation mapped to its server-side authorisation check.
- Migration 008 applied successfully in the target Neon branch, with no ownership-mismatch preflight exceptions.
- Automated cross-tenant denial tests for read, create, update, delete, preview and export paths.
- Tests demonstrate no cross-tenant rows or metadata are returned.
- All critical/high findings fixed and retested.

### 2. Security review

**Required work**
- Review Firebase session creation, verification, expiry, revocation and cookie settings.
- Review upload parsing, file-size limits, content handling, stored source bytes and download paths.
- Review public survey abuse protections and rate-limit behaviour when Neon is unavailable.
- Review AI Analyst prompt boundaries, schema validation and evidence handling.
- Review secrets, environment scopes, logs, error responses, dependency advisories and database privileges.
- Add a tested Content Security Policy only after enumerating required Firebase, Google, Gemini and application origins.

**Acceptance evidence**
- Threat model and security checklist.
- Independent review report with severity, affected component and remediation.
- No unresolved critical/high vulnerabilities.
- CSP report-only validation before enforcement, with documented exceptions.

## Priority 1 — Recovery and operations

### 3. Backup and restore

**Delivered tooling:** Phase 9.2 adds a pg_dump artifact verifier (custom archive listing plus SHA-256/size/timestamp; plain SQL header plus SHA-256) and a guarded custom-format restore command for a clearly labelled disposable PostgreSQL target. See [Phase 9.2 runbook](./phase-9/backup-and-recovery.md). These tools do not configure Neon backups or prove a restore has succeeded.

**Required work**
- Confirm the production Neon backup/PITR capability and retention configured for the actual plan.
- Document recovery-point and recovery-time objectives with the product owner.
- Perform a restore into an isolated target; never test destructive recovery against production.
- Validate restored schema, migration state, users/organisations, dataset metadata, source bytes and application workflows.
- Document who can initiate recovery and how the restored environment is verified.

**Acceptance evidence**
- Dated restore-drill record with start/end time, restore point, measured RPO/RTO and validation results.
- A repeatable runbook and named recovery owner.
- No claim of recoverability based only on a provider dashboard showing backups enabled.

### 4. Monitoring and incident response

**Required work**
- Define structured, privacy-safe events for authentication failures, API errors, rate-limit denials, upload failures, analysis failures and database health.
- Add monitoring for health endpoint failures, elevated 5xx rates, latency, database connection errors and rate-limit storage failures.
- Define alert thresholds and escalation channels; identify an accountable operator.
- Document triage, customer communication, containment, evidence preservation and post-incident review.
- Ensure logs never contain credentials, session tokens, raw survey answers or unnecessary personal data.

**Acceptance evidence**
- Alert tests reach the designated recipient.
- Runbooks exist for database outage, auth outage, abuse spike, data exposure and failed deployment.
- A named owner acknowledges operational responsibility.

### 5. Load and resilience testing

**Required work**
- Define expected pilot concurrency and representative data sizes before selecting load targets.
- Test upload, profiling, statistical analysis, survey submissions, AI Analyst and visualisation endpoints.
- Measure p50/p95 latency, throughput, error rates, database saturation and cost-sensitive AI usage.
- Test database degradation and recovery; confirm rate-limited endpoints fail safely.
- Establish quotas and concurrency limits based on measured capacity.

**Acceptance evidence**
- Reproducible test scripts and workload profile.
- Results include environment, commit SHA, data shape, concurrency and measurements.
- Agreed thresholds pass without data corruption or cross-tenant leakage.

## Priority 2 — User trust and release control

### 6. Retention, deletion and export

**Decision required before implementation:** retention periods and deletion obligations must be approved by the product owner and reviewed against applicable law and provider capabilities. Do not invent retention durations.

**Required work**
- Map personal data and customer content across Firebase, Neon, logs, backups and any future integrations.
- Define account closure, organisation deletion, survey response deletion, dataset deletion and export semantics.
- Decide how deletion requests interact with audit records, legal holds and backup expiry.
- Implement auditable deletion workflows and clear completion/failure states.
- Test that deleted content is not accessible through APIs, exports or stale references.

**Acceptance evidence**
- Approved data inventory and retention schedule.
- Documented deletion/export workflow and backup caveats.
- Automated tests for access revocation and deletion propagation.

### 7. Privacy and legal review

**Required work**
- Review privacy notice, terms, data-processing disclosures, subprocessors, international transfers and user rights.
- Explain what data is sent to Gemini, for what purpose, and which controls users have.
- Confirm that analytics and operational logs follow data-minimisation rules.
- Establish a support contact and process for privacy/security requests.

**Acceptance evidence**
- Approved, published user-facing documents.
- Data-flow and subprocessor register.
- Documented review and accountable approver.

### 8. Accessibility and usability

**Required work**
- Test keyboard-only operation, focus order/visibility, semantic labels, validation announcements and dialogs.
- Test chart alternatives, table equivalents, colour contrast, zoom/reflow and reduced motion.
- Test voice controls with microphone denied, unsupported browser and interrupted speech.
- Conduct representative user testing and prioritise barriers.

**Acceptance evidence**
- WCAG 2.2 AA-oriented audit with known exceptions.
- Automated and manual test records, including keyboard and screen-reader checks.
- Critical journey blockers resolved.

### 9. Deployment and rollback

**Required work**
- Verify migration ordering and rehearse migration/deployment rollback constraints.
- Document production environment variables and scopes without recording secret values.
- Define release smoke tests for login, workspace, upload, analysis, surveys, AI, visualisations and voice.
- Establish a rollback decision-maker and a tested procedure for application rollback and database compatibility.

**Acceptance evidence**
- Release checklist tied to an exact commit and deployment.
- Successful staging rehearsal.
- Rollback exercise with measured recovery time and no unplanned data loss.

## Release decision

A controlled pilot may begin only after Priority 0 gates pass, recovery and monitoring owners are assigned, and unresolved risks are explicitly accepted. Broad public launch requires all applicable gates to pass, including privacy/legal and accessibility review.

The release record must include:
- Commit SHA and deployment URL.
- Migration versions applied.
- CI and smoke-test results.
- Security review status and open findings.
- Restore-drill evidence and measured RPO/RTO.
- Load-test results and tested limits.
- Monitoring/alert owner.
- Privacy/accessibility approval status.
- Rollback owner and rehearsal result.
- Explicit go/no-go decision and approver.

## Immediate execution order

1. Run the new opt-in database integration test against a disposable Neon branch with migrations 001–009 applied; complete the route inventory and authenticated two-organisation HTTP tests.
2. Conduct the independent security review and remediate critical/high findings.
3. Run a Neon restore drill in an isolated environment.
4. Establish production alerts and incident runbooks.
5. Agree pilot workload targets and run load/resilience tests.
6. Obtain retention, privacy/legal and accessibility decisions before implementing policy-dependent workflows.
7. Rehearse release and rollback, then make a documented pilot go/no-go decision.

**Important:** This register is a plan, not evidence that any of the above controls have already passed.


### 4. Monitoring and incident response — implementation update

**Delivered code:** API ingress events now include request ID, method and sanitized route; downstream status and latency must be measured using hosting-provider request telemetry. Readiness failures emit safe dependency codes. The structured logger uses an allowlist and excludes request/response content, query strings, credentials, cookies, email addresses and survey answers. See [Phase 9.3 runbook](./phase-9/monitoring-and-incident-response.md).

**Still outstanding:** Configure and test Vercel/Neon alerts to an approved recipient, assign primary/backup incident owners, review log retention/drain access and complete tabletop exercises. Application log emission alone does not prove alert delivery or operational response.


### 5. Load and resilience — implementation update

**Delivered code:** A bounded read-only health smoke harness is available via `npm run load:health`. It blocks `rivilr.vercel.app`, limits request volume/concurrency/timeouts and reports latency/status summaries. See [Phase 9.4 runbook](./phase-9/load-and-resilience.md).

**Still outstanding:** No staging run or representative business-endpoint benchmark has been executed. Authenticated upload, analysis, survey, AI and visualisation workloads, controlled dependency-degradation tests and measured capacity limits remain acceptance gates.
