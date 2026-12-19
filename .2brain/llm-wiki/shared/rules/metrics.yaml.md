---
source: shared/rules/metrics.yaml
generated_at: 2026-12-19T10:51:21.092763+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/metrics.yaml

## Purpose
Declarative catalogue of every infrastructure Prometheus-style metric: its name, kind (counter, gauge or histogram), help text, label names and, for histograms, buckets. Dashboards and alert rules are written against these names, so they are kept as data that a twin can copy. Recording, `collect()` hooks and the registry remain code. A module's own metrics stay in its `metrics.ts`.

## Key elements
All entries sit under a top-level `metrics:` map. Each key is the camelCase name of the constant used in code. Fields are `name`, `kind`, `help`, optional `labelNames`, and `buckets` (histograms only).

- **HTTP**: `httpRequestsTotal`, `httpRequestErrorsTotal` (labels `method`, `route`, `status_code`), `httpRequestDuration` (histogram, seconds), `httpInflightRequests` (gauge).
- **Database**: `queryTimeoutsTotal` (MaxTimeMSExpired, answered 503), `databaseOperationDuration` (histogram by `collection`, `operation`, `outcome`).
- **Cache**: `cacheInvalidationFailuresTotal` (label `tag`), `cacheRequestsTotal` (label `result`: hit, miss, stale, refresh).
- **Outbox**: `outboxEventsPublishedTotal`, `outboxEventsRetriedTotal`, `outboxEventsDeadTotal`, and the gauge `outboxPendingEvents`.
- **Security/auth**: `securityEventsTotal` (label `event`, an audit action), `staleCredentialsTotal` (labels `kind`, `reason`).
- **Queues**: `queueJobsDeadLetteredTotal` (label `queue`), `queueHeldJobs` and `queueHeldJobsOldestAgeSeconds` (label `channel`).
- **Rate limiting**: `rateLimitStoreFallbackTotal` (label `namespace`), `rateLimitRefusalsTotal` (label `budget`).
- **Process**: `processUnhandledRejectionsTotal`, `processUptimeSeconds`, `nodejsHeapSizeLimitBytes`.
- **Crontab jobs** (gauges labelled `task`): `jobLastSuccessTimestampSeconds`, `jobLastRunTimestampSeconds`, `jobStaleAfterSeconds` (+Inf for a job that opts out).

## Relationships
- `securityEventsTotal` is labelled by audit action, which fits `shared/rules/audit-actions.yaml`.
- The crontab-job gauges and the dead-letter and held-job queue metrics fit `shared/rules/jobs.yaml`. This is inferred from the metric descriptions, not stated in the file.
- `src/modules/account/alerts.yaml` is a neighbour in the graph. Alert rules are written against the metric names defined here.

## Notes
- The file is not read at boot. `npm run regenerate` writes `src/infrastructure/observability/metrics.generated.ts` from it.
- A counter's name must end in `_total`. Only a histogram has `buckets`, in the unit its name states (seconds).
- The job gauges use the label `task`, not `job`. The scrape adds its own `job="api"`, and a clashing label would be renamed `exported_job`, which no rule would match.
- Renaming a `name` value breaks the dashboards and alert rules written against it.
