---
source: shared/rules/metrics.yaml
generated_at: 2026-12-15T06:02:37.489170+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/metrics.yaml

## Purpose
Declarative catalogue of every infrastructure metric: its name, kind, help text, label names and (for histograms) buckets. Dashboards and alert rules are written against these names, so they are kept as data. Recording, `collect()` hooks and the registry remain code. A module's own metrics stay in its `metrics.ts`.

## Key elements
All entries sit under a top-level `metrics:` map, keyed by the camelCase name of the constant the code uses. Each has `name`, `kind`, `help`, and optionally `labelNames` and `buckets`.

- **HTTP**: `httpRequestsTotal`, `httpRequestErrorsTotal` (counters, labelled `method`, `route`, `status_code`), `httpRequestDuration` (histogram, buckets 0.005–5 s), `httpInflightRequests` (gauge).
- **Database**: `queryTimeoutsTotal` (queries stopped at the server time limit, answered 503) and `databaseOperationDuration` (histogram by `collection`, `operation`, `outcome`, buckets 0.001–5 s).
- **Cache**: `cacheRequestsTotal` (label `result`: hit, miss, stale or refresh) and `cacheInvalidationFailuresTotal` (label `tag`).
- **Outbox**: `outboxEventsPublishedTotal`, `outboxEventsRetriedTotal`, `outboxEventsDeadTotal`, and the gauge `outboxPendingEvents`.
- **Security and auth**: `securityEventsTotal` (label `event`) and `staleCredentialsTotal` (labels `kind`, `reason`).
- **Queues**: `queueJobsDeadLetteredTotal` (label `queue`), and the gauges `queueHeldJobs` and `queueHeldJobsOldestAgeSeconds` (label `channel`).
- **Rate limiting**: `rateLimitStoreFallbackTotal` (label `namespace`) and `rateLimitRefusalsTotal` (label `budget`).
- **Process**: `processUnhandledRejectionsTotal`, `processUptimeSeconds`, `nodejsHeapSizeLimitBytes`.
- **Crontab jobs** (all gauges labelled `task`): `jobLastSuccessTimestampSeconds`, `jobLastRunTimestampSeconds`, `jobStaleAfterSeconds`.

## Relationships
- `src/modules/account/alerts.yaml` is the listed graph neighbour. Alert rules are written against the metric names defined here, which is why the names are treated as data.

## Notes
- The file is not read at boot. Per its header comment, `npm run regenerate` writes `src/infrastructure/observability/metrics.generated.ts` from it, so edits take effect only after running that command.
- Counter names must end in `_total`. Only histograms have `buckets`, and these are in the unit the metric name states (seconds).
- The job gauges use the label `task`, not `job`. The scrape already adds `job="api"`, and a clashing label would be renamed `exported_job`, which no rule would match.
- `queueHeldJobsOldestAgeSeconds` is absent when no job is held.
- `jobStaleAfterSeconds` is `+Inf` for a job that opts out of staleness.
