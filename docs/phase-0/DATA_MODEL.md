# RIVILR — Initial data model and ownership rules

**Status:** Logical model proposal; not yet a database migration.  
**Database recommendation:** PostgreSQL.

## Core entities

| Entity | Key relationships | Ownership and purpose |
|---|---|---|
| User | Memberships | Authenticated identity; no tenant-owned content by default |
| Organisation | Users through Membership | Tenant and billing/security boundary |
| OrganisationMembership | User + Organisation | Role, status, invitation and membership lifecycle |
| Project | Organisation; creator | Primary workspace container |
| SourceAsset | Organisation + Project + uploader | Immutable uploaded-file metadata, checksum, storage key and validation state |
| Dataset | Organisation + Project | Logical dataset identity |
| DatasetVersion | Dataset + SourceAsset | Immutable schema/data snapshot and version number |
| DatasetColumn | DatasetVersion | Stable column identity, source name, display name and inferred type |
| Transformation | Input/output dataset versions + actor | Reproducible preparation operation and lineage |
| Survey | Organisation + Project + owner | Survey identity and lifecycle |
| SurveyVersion | Survey + editor | Immutable published/draft question definition |
| SurveyQuestionVersion | SurveyVersion | Versioned question, type, options and validation |
| SurveyResponse | SurveyVersion | Submission metadata and lifecycle |
| SurveyAnswer | Response + QuestionVersion | Validated answer linked to exact question version |
| AnalysisRun | DatasetVersion + actor | Method, parameters, variables, diagnostics, result and engine version |
| ChartDefinition | DatasetVersion or AnalysisRun | Editable chart specification and provenance |
| Job | Organisation + actor + resource | Background work state, progress and retry metadata |
| AuditEvent | Organisation + actor | Security-sensitive and destructive activity |
| UsageRecord | Organisation + actor + resource | Auditable metering for later quotas/billing |

## Required invariants

1. Every tenant-owned record is scoped to one organisation.
2. A user may access a tenant-owned record only through an active organisation membership and an authorised role.
3. Project and child-resource organisation IDs must agree; enforce with foreign keys/constraints where practical and service checks everywhere else.
4. Dataset versions are immutable. A new import or transformation creates a new version.
5. Dataset columns have stable IDs within a dataset lineage; display labels may change without breaking saved analyses.
6. Survey responses refer to the exact published survey version and question version that collected them.
7. Analysis runs record dataset version, method identifier/version, variables, filters, missing-data policy, parameters, warnings and outputs.
8. Charts retain dataset/analysis provenance and can be marked stale when the source changes.
9. Audit events record actor, organisation, action, resource, timestamp and safe metadata; never store secrets.
10. Deletion behaviour must be explicit for each parent/child relationship and consistent with retention/legal requirements.

## Roles for the first release

- **Owner:** manage organisation, members and all organisation projects/resources.
- **Member:** access assigned projects and perform permitted project actions.
- Viewer/read-only role is deferred until a concrete MVP use case requires it.

## Migration rule

This document describes the logical model only. Do not generate a production schema until the authentication provider, tenant lifecycle, retention rules and hosting database are selected. The first migration must include tenant-scoped foreign keys, indexes, unique constraints and migration tests.
