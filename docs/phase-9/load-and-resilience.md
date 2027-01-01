# Phase 9.4 — Load and resilience testing

**Status:** A bounded, read-only health-endpoint smoke harness and safety tests are implemented. No staging workload has been run by this change, so no capacity, latency SLO or production-readiness claim is made.

## What is included

- `npm run load:health` sends GET requests only to `/api/health/live` and `/api/health/ready`.
- Reports request count, non-2xx/network/timeout failures, status counts, p50, p95 and maximum observed latency per endpoint.
- Defaults are deliberately small: 20 requests per endpoint, concurrency 2 and a 5-second timeout.
- Hard bounds prevent accidental large runs: at most 10,000 requests per endpoint, concurrency 25 and timeout 30 seconds.
- Unit tests verify production-target blocking, target allowlisting, bounded settings and read-only HTTP methods.

This is a health smoke test, not a representative benchmark of uploads, analysis, surveys, AI or visualisation.

## Run against a non-production environment

Use a dedicated staging deployment or local server. Never use the production URL or a database containing customer data.

```bash
RIVILR_LOAD_TEST_BASE_URL=https://staging.example.com npm run load:health
```

Optional settings:

```bash
RIVILR_LOAD_TEST_ITERATIONS=50
RIVILR_LOAD_TEST_CONCURRENCY=5
RIVILR_LOAD_TEST_TIMEOUT_MS=5000
```

The hostname must be localhost, visibly labelled staging/stage/preview/test/QA, or listed exactly in `RIVILR_LOAD_TEST_ALLOWED_HOSTS` (comma-separated hostnames). The known production hostname `rivilr.vercel.app` is blocked regardless of allowlist. Do not put credentials, query parameters or tokens in the target URL. The harness does not accept a path override, send authentication, mutate records or invoke business endpoints.

The readiness endpoint may return 503 when staging is missing Firebase Admin configuration, Neon connectivity or required schema. Such responses are reported as failures; do not weaken readiness checks to make the test green.

## Interpreting results

- p50/p95/max are observed request durations in milliseconds, not guarantees.
- Any non-2xx response, timeout or network failure counts as a failed request.
- Run at low concurrency first; increase gradually only with approval from the staging owner.
- Record the deployment URL, commit SHA, date/time, iterations, concurrency, timeout, response status counts and the JSON report.
- Compare repeated runs and correlate with Vercel request/runtime metrics and Neon compute/connection metrics. Middleware ingress logs do not contain downstream response status or end-to-end latency.
- Do not define production thresholds from this smoke test. Agree pilot concurrency, data sizes, latency/error budgets and cost limits before designing representative endpoint workloads.

## Required follow-on acceptance work

1. Provision an isolated staging deployment and disposable Neon branch with migrations 001–009.
2. Run the health smoke test and retain its report with exact commit/deployment details.
3. Add authenticated, tenant-isolated workload scenarios for CSV/XLSX upload, profiling, deterministic analysis, survey submissions and visualisation reads/writes; use generated fixtures and dedicated Firebase test identities.
4. Exercise dependency degradation in a controlled test environment (database unavailable, rate-limit store unavailable, AI provider unavailable) and verify safe errors, no silent rate-limit bypass, no partial/corrupt writes and successful recovery.
5. Measure p50/p95, throughput, 5xx/timeouts, database compute/connection saturation, upload size/row shape and AI request/cost counts.
6. Set concurrency limits, quotas and alert thresholds only after representative results and product-owner approval.

**Safety:** Never run load or failure-injection tests against `rivilr.vercel.app`, production Neon, or real customer data. Do not disable auth, rate limits or tenant checks to improve benchmark numbers.
