# Phase 0 — Product decisions register

**Status:** Product scope remains proposed where indicated; implementation technology decisions below are selected.
**Last reviewed:** 28 December 2026

This register separates approved engineering choices from product and commercial assumptions that still need validation.

| Decision | Baseline | Status |
|---|---|---|
| Initial customer | Independent researchers, research consultants and small research teams working with survey and tabular data; prioritise a Nigeria-led pilot. | Pending product approval |
| Core MVP promise | Create surveys, collect responses, prepare datasets, run defensible statistics and produce editable visualisations in one workspace. | Proposed |
| MVP statistics | Descriptives, frequencies, crosstabs, one-sample/independent/paired t-tests, one-way ANOVA, Pearson/Spearman correlation and chi-square, only after assumptions and edge cases are implemented. | Proposed; exact variants pending |
| Survey branching | Defer conditional branching from the first MVP; hide the logic editor until a deterministic rule engine and path tests exist. | Proposed |
| Dataset joins | Defer multi-dataset joins from the first MVP; preserve stable column IDs and lineage for later. | Proposed |
| Identity provider | Firebase Authentication with Firebase Admin server-side token verification and HTTP-only session cookies. | Selected |
| Application database | Neon PostgreSQL as the relational system of record; database connections remain server-only. | Selected |
| Hosting and data region | Select only after provider, budget, privacy and residency review. Do not promise Nigerian data residency until verified. | Pending approval |
| Pricing | Invite-only or limited free pilot; meter usage internally before publishing paid tiers. | Proposed |
| AI provider | Use a provider adapter and structured tool-calling boundary. Keep credentials server-side; model output must never be the source of statistical calculations. | Architecture rule |
| Backend | Retain Next.js for the web application; introduce Python/FastAPI for analytical workloads when Phase 2/3 begins. | Recommended |
| Object storage | Private S3-compatible storage; signed, short-lived access only. | Recommended |
| Background jobs | Start without a queue if operations are short and bounded; add a durable worker when justified. Redis is not a default dependency. | Recommended |

## MVP scope proposal

**Include:** account/project foundations, CSV/XLSX ingestion, profiling, deterministic approved statistics, core survey lifecycle, evidence-backed text AI and editable core charts.

**Defer:** conditional branching, ambiguous multi-source joins, advanced statistical/ML methods, broad integrations, scheduled agents, full dashboard composition and voice output.

## Approval checklist

- [ ] Confirm initial customer segment and pilot geography.
- [ ] Approve exact inferential-test variants and missing-data policies.
- [ ] Approve deferring survey branching and dataset joins.
- [ ] Select hosting provider and data region after privacy/cost review.
- [ ] Approve invite-only/free pilot stance.
- [x] Select identity provider and application database: Firebase Authentication + Neon PostgreSQL.

Product, privacy, data-region and commercial assumptions remain open until explicitly approved.
