# Phase 4 — Survey Studio and response collection

**Status:** Implemented in code; apply the Phase 4 Neon migration before using surveys in a live environment.

## Delivered
- Project-scoped survey creation and management with draft, published and closed states.
- Question editor for text, number, single choice, multiple choice, dropdown, rating, Likert, yes/no and date.
- Required flags, option validation, question ordering, deletion and editing.
- Public respondent page and non-guessable UUID survey URLs.
- Immutable published survey versions; each response records the exact published version.
- Server-side answer validation, idempotent submission keys, per-survey/IP submission throttling and closed-survey protection.
- Response management with respondent name/email filters, individual answer inspection and filtered CSV export.
- Per-question response summaries with explicit valid/missing counts and denominators; multiple-choice summaries count distinct respondents per option.
- Conversion of responses from a published version into a normal versioned RIVILR dataset with profiling, stable column IDs and source lineage metadata.

## Scope and safeguards
- Conditional branching is deferred; no logic editor is shown.
- Responses are anonymous by default; optional name and email fields are respondent supplied, not verified identities.
- Public submissions are limited to 20 per IP hash per survey per 10-minute window. Configure IP_HASH_SECRET as a long random secret in production.
- Public identifiers are UUIDs; they are not authentication. Do not place sensitive survey links in public channels.
- Conversion is synchronous and capped at 25,000 responses; no durable worker exists.
- Response lists and CSV export are capped at the latest 1,000 matching responses in this release; the summary aggregates all responses for the currently published version.
- Apply neon/migrations/202612280004_phase4_surveys.sql after migrations 001–003.
- No live database migration is applied automatically by this code change.

## Verification
Run npm test, npm run typecheck, npm run lint and npm run build. Automated tests cover question/answer validation, supported question types, schema contracts, public API guards, version linkage, response filters, summary denominators and dataset conversion structure. Live persistence and tenant isolation require Firebase/Neon credentials and all four migrations.
