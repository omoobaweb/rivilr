# Phase 9.3 — Monitoring and incident response

**Status:** Structured request telemetry, privacy-safe log field filtering, health-failure events and an operational runbook are implemented. Provider-side alert delivery and a live incident exercise remain operator acceptance gates.

## What the application emits

- API ingress events include request ID, method and sanitized route. Middleware does not claim downstream response status or end-to-end duration; use Vercel's request metrics/runtime telemetry for those measures.
- Readiness failures emit a dependency event for Neon connectivity, required rate-limit storage, or Firebase Admin configuration.
- Events are JSON records suitable for Vercel runtime logs or a log drain.
- Only allowlisted operational fields are emitted. Query strings, request/response bodies, cookies, authorization headers, database URLs, email addresses and survey answers are excluded.
- Opaque resource IDs are normalized in route labels. Do not add customer content or secrets to log fields.

## Where to inspect

1. Open the RIVILR project in Vercel and inspect the deployment's Runtime Logs.
2. Filter for `request.completed`, `health.readiness_failed` and the `X-Request-Id` returned to the client.
3. Inspect Neon project monitoring for database availability, compute/connection saturation and storage signals.
4. Configure provider-side log drains/alerts only after selecting an authorised destination and access policy. No external alert destination or credentials are hardcoded by this change.

## Alert policy to configure

Set alerts in the hosting/database monitoring provider and route them to the accountable on-call contact. Thresholds below are intentionally placeholders until pilot traffic and an owner are agreed:

| Signal | Suggested trigger to tune | First response |
|---|---|---|
| Readiness failures | Consecutive failures over an agreed evaluation window | Check Neon availability, DATABASE_URL scope and migrations; compare Firebase Admin configuration |
| HTTP 5xx rate | Sustained rate above an agreed baseline | Group by route/status; inspect request IDs and deployment changes |
| API latency | p95 exceeds the agreed pilot target | Identify slow route and database query/compute pressure |
| Authentication failures | Sudden increase above normal baseline | Check Firebase status, authorised domains and session verification; investigate abuse |
| Upload failures | Sustained increase or repeated parser/size errors | Check limits, storage/database health and recent file-format changes |
| AI investigation failures | Sustained increase or provider errors | Check server-side Gemini configuration, quota and upstream status |
| Rate-limit storage failures | Any sustained inability to persist rate-limit state | Treat as a protection degradation; inspect Neon and do not silently bypass limits |

Do not invent numeric thresholds before a baseline, workload and escalation owner exist. Health endpoints are probes, not a replacement for alert delivery.

## Incident response

1. **Declare and assign:** identify incident lead, severity, affected service, start time and communication owner.
2. **Triage:** use health endpoints, deployment/runtime logs, Neon status/metrics and request IDs. Avoid copying secrets or customer payloads into incident notes.
3. **Contain:** pause affected workflows or deployments when necessary; revoke exposed credentials; restrict abusive traffic; preserve relevant logs.
4. **Recover:** use the relevant service runbook. For database corruption or deletion, follow the isolated recovery process in [Phase 9.2](./backup-and-recovery.md); never experiment on the production database.
5. **Verify:** run login, workspace, dataset, analysis, survey and AI smoke tests appropriate to the incident. Confirm tenant isolation and data integrity.
6. **Communicate:** provide timely, factual updates through the approved customer channel; do not speculate about scope or impact.
7. **Review:** record timeline, root cause, impact, evidence, corrective actions, owners and due dates. Keep customer data and credentials out of the postmortem.

## First-response runbooks

### Neon/database unavailable
- Check `/api/health/live` and `/api/health/ready`.
- Inspect Neon status, compute state, connection errors and the current deployment's environment-variable scope.
- Do not rotate or paste credentials into logs. Verify migrations on a non-production branch if schema drift is suspected.
- If data loss/corruption is suspected, preserve the current branch and follow the isolated restore drill.

### Firebase authentication unavailable
- Check Firebase project status and Admin environment configuration.
- Verify authorised domains and deployed environment scopes.
- Distinguish Firebase credential rejection from RIVILR session/database provisioning errors using request ID and safe error code.
- Do not log ID tokens, session cookies or private keys.

### Gemini/AI Analyst unavailable
- Check provider status, quota and server-only key configuration.
- Confirm deterministic analysis endpoints remain available independently.
- Communicate degraded AI capability without fabricating analysis results.

### Suspected data exposure or tenant-isolation failure
- Restrict the affected route/workflow and preserve access/audit evidence.
- Assign a security incident lead; assess affected tenants and data categories using minimum necessary access.
- Revoke compromised credentials/sessions where appropriate.
- Follow approved privacy/legal notification procedures; do not make unsupported claims about impact.

### Failed deployment
- Compare deployment commit and last known-good deployment.
- Use the documented Vercel rollback process only after checking database migration compatibility.
- Do not roll back application code across an irreversible schema change without an approved compatibility plan.

## Operator acceptance checklist

- [ ] Assign primary and backup incident owners and approved escalation channel.
- [ ] Configure Vercel/Neon alerts and prove a test alert reaches the owner.
- [ ] Review log-drain destination, retention, access controls and data residency before enabling it.
- [ ] Confirm a sample request can be traced using its response `X-Request-Id`.
- [ ] Confirm logs contain no tokens, cookies, connection strings, emails, raw survey answers or request bodies.
- [ ] Rehearse one database-outage and one failed-deployment tabletop scenario.
- [ ] Record alert delivery, acknowledgement and recovery timings.
- [ ] Review this runbook after every material incident.

**Exit gate:** monitoring is not complete until alert delivery is tested, incident owners are named, and at least one incident exercise is recorded.
