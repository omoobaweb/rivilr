# Phase 9 — Production assurance

## Phase 9.1 — Tenant isolation verification

**Status:** Automated database-backed verification added; must be run against a disposable Neon branch before it can be marked passed.

## Phase 9.2 — Backup and recovery

**Status:** Backup artifact verification and a guarded restore-drill command are implemented. A real Neon restore drill and measured recovery evidence are still required.

See [Backup and recovery runbook](./backup-and-recovery.md).

## Objective

Prove that the database rejects cross-organisation ownership relationships and that inactive memberships do not satisfy the active-membership access predicate. This complements the existing source-contract tests; it does not replace authenticated HTTP end-to-end tests or an independent security review.

## Automated coverage

- A suspended membership cannot retrieve a project through the active-membership join used by the API.
- A dataset cannot be created with an organisation ID and a project owned by another organisation.
- A survey cannot be created with an organisation ID and a project owned by another organisation.
- An analysis run cannot reference a dataset owned by another organisation/project.
- A survey response cannot be stored under a tenant different from its parent survey.

The test creates uniquely named fixture users and organisations and removes them in a `finally` block. It uses only a dedicated test database URL and is skipped by default when that variable is absent.

## Run safely

1. Create a disposable Neon branch from the intended schema.
2. Apply migrations 001–009 to that branch.
3. Set `RIVILR_TEST_DATABASE_URL` in the local test environment to that branch's connection string. Never use the production URL.
4. Run `npm test`.
5. Confirm the database-backed test passes rather than being skipped.

The test performs inserts and cleanup. It must never be pointed at production or a database containing customer data.

## Remaining release gates

- Exercise authenticated API routes with two Firebase test identities and two organisations (read, create, update, delete, preview and export).
- Verify invited and suspended users are denied consistently across all protected routes.
- Verify public survey endpoints expose only published survey content and bind submissions to the owning tenant.
- Record the route/resource authorisation matrix and have an independent reviewer inspect the result.

**Completion rule:** Phase 9.1 is not complete until the opt-in database test and the authenticated two-tenant HTTP suite pass in a non-production environment.

## Phase 9.3 — Monitoring and incident response

**Status:** Structured, privacy-safe request telemetry and readiness-failure events are implemented. Provider-side alert delivery, named incident owners and a live incident exercise remain outstanding.

See [Monitoring and incident response runbook](./monitoring-and-incident-response.md).


## Phase 9.3 — Monitoring and incident response

**Status:** Privacy-safe request ingress telemetry and readiness-failure events are implemented. Provider-side alert delivery, named incident owners and a live incident exercise remain outstanding.

See [Monitoring and incident response runbook](./monitoring-and-incident-response.md).

## Phase 9.4 — Load and resilience testing

**Status:** A bounded, read-only health smoke harness and safety tests are implemented. No staging workload or representative capacity benchmark has been executed.

See [Load and resilience runbook](./load-and-resilience.md).
