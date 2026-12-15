---
source: shared/rules/metrics.yaml
generated_at: 2026-12-14T10:40:16.805989+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/metrics.yaml

## Purpose
Declarative catalog of every infrastructure metric: its name, kind, help text, label names and (for histograms) buckets. Dashboards and alert rules are written against these names, so they are kept as data. Recording, `collect()` hooks and the registry remain code, and a module's own metrics stay in its `metrics.ts`.

## Key elements
- `metrics:` – top-level map; each entry is keyed by the camelCase name of the constant the code uses.
- Per-entry fields: `name` (Prometheus name), `kind` (`counter`, `gauge` or `histogram`), `help`, optional `labelNames`, and `buckets` (histograms only, in the unit the name states).
- HTTP: `httpRequestsTotal`, `httpRequestDuration`, `httpRequestErrorsTotal`, `httpInflightRequests`.
- Database/queries: `queryTimeoutsTotal` (MaxTimeMSExpired, answered 503), `databaseOperationDuration` (by collection, operation, outcome).
- Cache: `cacheRequestsTotal` (hit/miss/stale/refresh), `cacheInvalidationFailuresTotal`.
- Outbox: `outboxEventsPublishedTotal`, `outboxEventsRetriedTotal`, `outboxEventsDeadTotal`, `outboxPendingEvents`.
- Security/auth: `securityEventsTotal`, `staleCredentialsTotal`.
- Queues: `queueJobsDeadLetteredTotal`, `queueHeldJobs`, `queueHeldJobsOldestAgeSeconds`.
- Rate limiting: `rateLimitStoreFallbackTotal`, `rateLimitRefusalsTotal`.
- Process: `processUnhandledRejectionsTotal`, `processUptimeSeconds`, `nodejsHeapSizeLimitBytes`.
- Crontab jobs: `jobLastSuccessTimestampSeconds`, `jobLastRunTimestampSeconds`, `jobStaleAfterSeconds` (all labelled by `task`).

## Relationships
- `src/modules/account/alerts.yaml` – alert rules are written against the metric names defined here, so renaming a `name` here affects rules there.

## Notes
- Not read at boot; changes take effect only after running `npm run regenerate`, which writes `src/infrastructure/observability/metrics.generated.ts` from this file.
- A counter's `name` must end in `_total`; only histograms carry `buckets`.
- Job metrics use the label `task` rather than `job` because the scrape adds its own `job="api"`; a clashing label would be renamed `exported_job` and no rule would match.
- `jobStaleAfterSeconds` is `+Inf` for a job that opts out of staleness checks.
- `queueHeldJobsOldestAgeSeconds` is absent when no job is held.
