# Phase 7 — Voice Analyst and evidence-backed reports

## Delivered initial vertical slice
- Browser speech-to-text with a visible, editable transcript and microphone permission/error handling.
- Voice requests call the existing Phase 5 AI Analyst endpoint; there is no second statistical engine.
- Browser text-to-speech includes an explicit stop/interruption control.
- Text entry remains available when speech recognition is unsupported or permission is denied.
- Dataset report preview compiles saved analyses, AI investigations and visualisations for the current dataset version.
- Excel export creates an XLSX workbook with Overview, Analyses, Investigations and Visualisations sheets.
- Print / Save PDF uses the browser print dialog; it does not create a server-side PDF.
- Report endpoints require authentication and active organisation membership and do not return raw dataset rows.

## Setup
No new database migration is required. Apply migrations 001–006 as described in the earlier phase guides. Excel export uses the already-installed ExcelJS package. AI questions still require the server-only GEMINI_API_KEY and optional GEMINI_MODEL.

## Trust and limitations
- Voice transcription does not calculate or modify results; it calls the same validated Phase 5 endpoint as typed questions.
- Reports are limited to the current immutable dataset version and include up to 100 recent saved records per type.
- Speech support and recognition quality depend on browser/device; users can edit the transcript and use text input.
- PDF output is browser print-to-PDF, not a generated or archived server document.
- No scheduled reports, background jobs, multi-turn voice sessions or native mobile speech SDK yet.
- No external connector is enabled in this slice. A provider decision and OAuth/credential, sync, lineage and revocation policy are required before a connector can be safely enabled.

## Verification
Contract tests cover reuse of the existing Analyst, browser voice fallback/interruption, organisation access, current-version report scoping and export surfaces. Merge gate: lint, typecheck, tests and production build.
