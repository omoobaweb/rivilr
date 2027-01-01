# Tenant isolation: Neon validation runbook

Migrations 008 and 009 are merged as application changes, but neither has **been applied** to any Neon branch. Validate it on a disposable/non-production Neon branch before production.

## 1. Create a safe test branch

In the Neon Console, create a branch from the intended production branch. Do not point the app's production `DATABASE_URL` at this test branch. Confirm migrations 001–007 are already applied to the test branch.

## 2. Run the read-only preflight

Open the Neon SQL Editor for the test branch and run:

`neon/diagnostics/tenant_isolation_preflight.sql`

All eleven `mismatch_count` values must be zero. If any value is non-zero, stop. Inspect and remediate the affected records deliberately; do not change tenant IDs merely to make the migration pass.

## 3. Apply migrations 008 and 009

Run `neon/migrations/202701010008_tenant_isolation_constraints.sql`, then `neon/migrations/202701010009_tenant_child_relationships.sql` in the test branch. Both migrations include preflight checks and stop if they detect inconsistent existing ownership or cross-dataset references.

## 4. Verify constraints

Run `neon/diagnostics/tenant_isolation_verification.sql`. Expected results:
- `missing_constraints = 0` (all thirteen required foreign keys)
- `version_columns_missing_dataset_id = 0`
- `version_columns_linking_different_datasets = 0`
- `dashboard_items_missing_dataset_id = 0`
- `dashboard_items_linking_different_datasets = 0`

## 5. Exercise tenant access

Using two test organisations and users with separate memberships, verify that a user from organisation A cannot read, mutate, export, or infer the existence of organisation B's datasets, analyses, AI investigations, visualisations, dashboards, surveys or responses through authenticated endpoints. Also verify suspended/invited memberships are denied. Public survey response submission is intentionally unauthenticated, but must only accept a currently published survey and must bind the response to that survey's own organisation/project/version.

## 6. Production rollout

Only after the test branch passes:
1. Take/confirm a recoverable Neon restore point.
2. Repeat the read-only preflight on the production branch.
3. Apply migration 008 during a controlled maintenance window.
4. Run the verification SQL and smoke-test sign-in, dataset reads/uploads, analyses, AI Analyst, charts, dashboards, survey publishing and public submissions.

Never paste `DATABASE_URL` or credentials into chat. This runbook is operational guidance; it does not claim that the database migration or two-tenant runtime tests have already run.
