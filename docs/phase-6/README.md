# Phase 6 — Visualisation Studio and saved dashboards

## Delivered initial vertical slice

- Dataset-scoped Visualisation Studio embedded in the dataset detail page.
- Bar, line, pie/donut-style, scatter and table visualisations.
- Manual chart builder with category/X column, numeric Y column and count/sum/average aggregation.
- Natural-language chart planning through the configured Gemini model. The planner receives the question and dataset schema only; it does not receive dataset rows or calculate chart values.
- Server-side deterministic aggregation from the exact current dataset version.
- Saved chart specifications and computed results, including source dataset-version references.
- Saved chart editing re-runs the query against the current dataset version.
- Saved chart deletion and organisation-scoped history.
- Dataset-version staleness indicators.
- Dashboard composition from 1–20 saved charts belonging to the same dataset.
- Responsive chart cards, data-table alternative and visible truncation/source notes.

## Setup

Apply `neon/migrations/202612290006_phase6_visualisations.sql` after migrations 001–005.

Natural-language chart planning reuses the Phase 5 server-only Gemini configuration:

- `GEMINI_API_KEY` — required for natural-language chart requests.
- `GEMINI_MODEL` — optional; defaults to `gemini-2.5-flash`.

Manual chart creation and editing do not require Gemini.

## Trust and data boundaries

- All chart data is calculated by server code from stored dataset rows.
- Gemini receives only the natural-language question and the schema (column IDs, labels and inferred types); raw dataset rows are not included in the prompt.
- Gemini's proposed chart specification is checked against supported chart types, aggregations and exact dataset column IDs before execution.
- Every saved chart stores its exact dataset version, chart configuration and calculated result.
- Charts and dashboards require active organisation membership.
- Source-version changes cause existing charts to be marked stale; editing a stale chart recalculates it against the current version.
- Numerical aggregations are not invented by the model.

## Current limits and deferred work

- Synchronous processing for datasets up to 25,000 rows.
- At most 30 category groups, 500 scatter points and 100 rows in a table preview.
- Dashboards are scoped to one dataset; cross-dataset dashboards are not included.
- Dashboard rename/delete, drag-and-drop layout, export, scheduled refresh and sharing links are deferred.
- No voice chart requests yet; voice interaction belongs to Phase 7.
- No advanced calculated fields, binning, date bucketing, multi-series grouping or interactive dashboard filters yet.
- A saved chart stores the computed result snapshot as well as its query specification; it does not silently refresh in the background.

## Verification

Automated contract tests cover organisation membership checks, deterministic row aggregation, schema/version binding, supported chart types, output caps, chart editing/deletion and dashboard composition. The merge gate remains the repository CI workflow (lint, typecheck, tests and production build).
