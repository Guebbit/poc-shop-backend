---
source: docker/observability/prometheus.alert-rules.root.yaml
source_sha256: 07195cc5d742a462cef38e09362ac886ef287d554e8549f63249c08dea7276cb
context_sha256: 9e84d994ddff0fc19eefd28116cadb086a82437b3d27542f2b170d5ac87232ff
generated_at: 2026-12-19T10:28:27.908213+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.alert-rules.root.yaml

## Purpose
Prometheus alert rules for the local API stack. Dashboards are visual, so this file defines the actionable SRE thresholds: starter coverage for availability, errors, latency, load, memory, queues, the outbox and scheduled jobs. Everything lives in one rule group, `api.rules`.

## Key elements
Alerts visible in the file, grouped by concern:

- **Availability**
  - `ApiDown` (critical): `up{job="api"} == 0` for 1m.
  - `WorkerDown` (critical): `up{job="worker"} == 0` for 1m. Without it, queued jobs stall while the API keeps answering.
- **Stuck queue work**
  - `HeldJobsStuck` (critical): `max by (channel) (queue_held_jobs_oldest_age_seconds) > 900`. It catches a worker that answers scrapes but drains nothing.
  - `QueueJobsParked` (warning): `increase(queue_jobs_dead_lettered_total[15m]) > 0`.
  - `OutboxEventsDead` (warning): `increase(outbox_events_dead_total[15m]) > 0`.
- **Crash loop**
  - `ApiRestarting` (critical): `changes(process_start_time_seconds{job="api"}[15m]) > 2`. It covers restarts too fast for `ApiDown` to fire.
- **Dependencies**
  - `DependencyUnavailable` is defined as two rules under one name, using `dependency_up`.
  - The database rule is critical after 1m. The cache and queue rule is warning after 5m.
- **Traffic and resources**
  - `HighErrorRate` (warning): 5xx share of requests above 5% for 5m. It counts 5xx only.
  - `HighP95Latency` (warning): `histogram_quantile` p95 above 2s for 5m.
  - `HighInFlightRequests` (warning): `http_requests_in_flight > 100` for 2m.
  - `HighHeapUsage` (warning): `nodejs_heap_size_used_bytes / nodejs_heap_size_limit_bytes > 0.90` for 5m.
- **Scheduled jobs**
  - `ScheduledJobStale` (warning): `time() - job_last_success_timestamp_seconds` compared with `job_stale_after_seconds`. It only takes jobs whose threshold is a day or more.
  - `ScheduledJobNeverSucceeded` (warning): `job_last_run_timestamp_seconds unless on (task) job_last_success_timestamp_seconds` for 1h. It covers every job.
  - A further rule for jobs with `staleAfter` under a day (the comment calls it `FrequentSweepStale`) is cut off in the visible content.

## Relationships
- `prometheus.app-scrape.yaml`: The rules depend on scrape jobs named `api` and `worker`, since `up{job=...}` and `process_start_time_seconds{job="api"}` need those labels. The `ApiRestarting` comment says to scrape every copy as its own target, not through a balancer. That is a scrape-config concern.
- `prometheus.alert-rules.yaml`: A sibling rules file. This file's content doesn't show how the two are loaded or split.

## Notes
- Comments in the file say Alertmanager mutes the alerts that follow from the database dependency alert. That is configured in `alertmanager.config.template.yaml` under `inhibit_rules`, not here. `ApiDown` also mutes `ApiRestarting`.
- `RateLimitStoreFallback` covers the rate-limit Redis. `DependencyUnavailable` does not.
- `HighHeapUsage` uses the V8 heap limit as its denominator. The comment explains that `nodejs_heap_size_total_bytes` made the alert fire permanently.
- `ScheduledJobStale` falls back to 172800s (2 days) when no threshold series exists. The comment says this must be changed together with the code's `DEFAULT_STALE_AFTER_SECONDS`. A threshold of `none` is `+Inf`, so the alert never fires.
- Metrics are registered in the app's code, for example `infrastructure/observability/metrics-registry` and `metrics-queue`, and `src/modules/observability/metrics.ts`. Renaming a metric there silently breaks the matching rule here.
- Several alerts use `for: 0m`. They fire on the first evaluation where the condition holds.
