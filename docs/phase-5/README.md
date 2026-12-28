# Phase 5 — AI Analyst and evidence-backed investigation

## Goal
Let an authenticated user ask natural-language questions about a dataset and receive a transparent explanation backed by calculations from the Phase 3 deterministic engine.

## Delivered vertical slice
- Dataset-scoped AI Analyst panel with prompt examples, clarification state, loading/error states and investigation history.
- Server-only Gemini integration using `GEMINI_API_KEY`; model is configurable with `GEMINI_MODEL` (default `gemini-2.5-flash`).
- AI planner maps questions to the supported Phase 3 methods: descriptive, frequency, crosstab, chi-square, t-test, one-way ANOVA and Pearson/Spearman correlation.
- Server validates the returned method/spec against the dataset's real column IDs and runs `analyse()`. The LLM never computes, edits or supplies numerical results.
- Explanation prompt receives only the deterministic output and method diagnostics, not the dataset's raw row records.
- Persisted investigations include exact dataset version, parameters, result, engine version, explanation, model and evidence snapshot.
- Organisation membership is checked on both history and create endpoints; audit events are recorded.

## Configuration
Set server-only `GEMINI_API_KEY` in the local environment and deployment environment. Optional `GEMINI_MODEL` selects the Google Gemini model identifier. Never expose the key with a `NEXT_PUBLIC_` prefix. The feature returns a clear configuration error when the key is absent.

Apply `neon/migrations/202612290005_phase5_ai_investigations.sql` after migrations 001–004.

## Trust and safety boundaries
- The AI chooses and explains a supported analysis; deterministic code calculates all statistics.
- Unsupported or ambiguous questions return a clarification rather than fabricated findings.
- Column IDs and inferred types are sourced from the dataset schema; server-side statistical validation is authoritative.
- Explanations are constrained to the result evidence and must preserve supplied numeric values.
- Investigations are tied to the exact dataset version. A changed dataset version does not reuse old investigations as current results.
- Only organisation members can view or create investigations for their datasets.
- Raw dataset rows are never sent to Gemini by this feature; rows are read server-side only for deterministic analysis.
- Questions are capped at 1,200 characters; supported datasets are capped at 25,000 rows.

## Known limitations
- One question and one supported analysis per investigation; multi-step agent workflows are not enabled.
- The model may request clarification for complex or ambiguous questions.
- No causal inference, predictive modelling, regression, transformations, multiple-testing correction, document/web retrieval, voice interface, or cross-dataset joins.
- No streamed explanation; requests are synchronous with a provider timeout.
- Provider availability, model quotas and API costs depend on the configured Google account and model.
- Statistical assumption diagnostics remain those returned by the Phase 3 engine; AI does not replace formal diagnostics.

## Verification
Automated tests cover route authorization guards, model key isolation, deterministic engine invocation, evidence persistence contracts and migration constraints. Full CI (lint, typecheck, tests, production build) is the merge gate.
