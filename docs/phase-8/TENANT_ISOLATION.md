# Tenant-isolation implementation slice

**Status:** Code and migration committed for review; not yet applied to the production Neon database.  
**Migrations:** `202701010008_tenant_isolation_constraints.sql` and `202701010009_tenant_child_relationships.sql`  
**Depends on:** migrations 001–008.

## What this adds

- Composite foreign keys ensure datasets, surveys and import jobs belong to a project in the same organisation.
- Analysis runs, AI investigations, visualisations and dashboards must reference a dataset with the same organisation and project IDs.
- Survey responses must carry the same organisation and project as their parent survey.
- Dashboard items are bound to the same dataset as both their dashboard and saved visualisation.
- Import jobs cannot point at a dataset from another organisation or project.
- Dataset-version column associations cannot connect a version and column from different datasets; new writes explicitly persist the dataset ID.
- A preflight block stops migration when existing records contain inconsistent tenant relationships; it does not silently rewrite ownership.
- Automated repository contract tests verify the constraints and the presence of active-membership checks in tenant API routes.

## What this does not prove

These database constraints are defence in depth. They do not replace per-request Firebase authentication and active membership checks, nor do static source-contract tests replace end-to-end tests against two real organisations. The independent security review and cross-tenant runtime integration tests remain release gates.

## Apply

After confirming migrations 001–007 are applied, run the read-only preflight, then apply migrations 008 and 009 in a non-production Neon branch. If the preflight raises an ownership-mismatch exception, stop and investigate the affected rows before attempting remediation. Do not bypass the checks or assign records to a tenant by guesswork.

After applying, run the CI suite and exercise two-organisation denial tests against a non-production database.
