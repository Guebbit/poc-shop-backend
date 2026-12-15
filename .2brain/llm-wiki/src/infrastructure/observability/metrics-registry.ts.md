---
source: src/infrastructure/observability/metrics-registry.ts
source_sha256: d1af9d827f5f0d0b7d2fa76f28b1a42c914444e14b0ff15fb8350fc5bb924ced
context_sha256: 936c8b16b04bc81e6727b3f5c0cf23c3ef4250fe5709f9ce83ac4045b7ec5be4
generated_at: 2026-12-14T11:10:24.844819+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/metrics-registry.ts

## Purpose
Owns the shared prom-client registry and the process-wide metrics that describe the registry/process itself rather than any one domain: default runtime collectors, uptime, V8 heap ceiling, and per-job crontab outcome timestamps. It was split out of `metrics-http.ts` so every module's `metrics.ts` can register onto the registry without reaching into an HTTP-named file.

## Key elements
- `metricsRegistry` — re-export of prom-client's default global `register`. All modules register against this single instance. `GET /observability/metrics/overview` also reads domain counters by name off it.
- `collectDefaultMetrics(...)` — called at import time to install the standard runtime collectors (CPU, memory, event loop lag, GC, etc.).
- `process_uptime_seconds` gauge — added because prom-client omits it. It is set from `process.uptime()` at scrape time.
- Heap size limit gauge (bytes) — configured from `infrastructureMetricData.nodejsHeapSizeLimitBytes` and set from `getHeapStatistics().heap_size_limit` at scrape time. This is the fixed V8 ceiling, so `used / limit` is a meaningful "near OOM" ratio, unlike `used / total`.
- `collectJobGauge(name, gauge, pick)` — internal helper that resets a gauge and refills it from `listLeaseSummaries()` at scrape time. Values are in seconds (`date.getTime() / 1000`), labelled by `task`.
- Job last-success gauge and job last-run gauge — built on `collectJobGauge`, reporting `lastSuccessAt` and `lastRunAt` for each crontab job.
- `DEFAULT_STALE_AFTER_SECONDS` — `172_800` (two daily runs). It is the fallback stale threshold for jobs without `staleAfter`.
- Job stale-after gauge and `setJobStaleThresholds(jobs)` — publishes each job's threshold, keyed by `task`. A `staleAfter` of `'none'` is published as `Infinity`.
- `getPrometheusMetrics()` — returns `metricsRegistry.metrics()`, the Prometheus text body for `/metrics`. This runs every `collect()` hook.

## Relationships
- `src/infrastructure/persistence/lease.ts` — supplies `listLeaseSummaries` and the `LeaseSummary` type. The job gauges read these lease rows, which the cron container writes.
- `src/infrastructure/adapters/logger.ts` — its `logger` records a warning when a gauge read fails.
- `src/infrastructure/observability/metric-config.ts` — `gaugeConfig(...)` builds each gauge's name/help config from the generated metric data.
- `src/app/process-boot.ts` — the app tier that owns the job list. It is the natural caller of `setJobStaleThresholds`, since the list is passed in so `infrastructure` imports no kernel type.
- Sibling files (`src/infrastructure/observability/metrics-http.ts`, `metrics-cache.ts`, `metrics-database.ts`, `metrics-outbox.ts`, `metrics-process.ts`, `metrics-queue.ts`, `metrics-rate-limit.ts`, `security-events.ts`), `src/infrastructure/persistence/command-metrics.ts` and `src/modules/account/metrics.ts` — these are metrics modules that register their own metrics onto `metricsRegistry`.

## Notes
- Job gauges run I/O in `collect()` because the data comes from a different process (the cron container). They skip the query when `mongoose.connection.readyState` is not `connected`, so a scrape never waits on mongoose buffering. Read failures are logged and the gauge stays empty.
- The gauge is `reset()` on every scrape, so deleted lease rows disappear. A job with no date is left unset instead of `0`, so a fresh deployment doesn't trigger a false staleness alert.
- The label is `task`, not `job`, because Prometheus's scrape-added `job="api"` would otherwise turn it into `exported_job`.
- `DEFAULT_STALE_AFTER_SECONDS` must be kept in sync with the `ScheduledJobStale` fallback in `prometheus.alert-rules.root.yaml`.
- The gauges are assigned to underscore-prefixed unused variables. Constructing them registers them, which is the intended side effect.
- Importing this module has side effects: it installs the default collectors and registers the gauges.
