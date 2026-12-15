---
source: docker/observability/prometheus.alert-rules.yaml
source_sha256: 3d131c9eff486af4ba1f386e31eaa008920f8c9f05e71b9cf810aa3b039fee8a
context_sha256: 3c280f4b17e177a9951f1b363b309a9627eb6b6410b00e2e988578b0e267b4b5
generated_at: 2026-12-14T09:54:30.608867+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.alert-rules.yaml

## Purpose
Generated Prometheus alert-rule file for the local API stack. It turns the observability metrics into actionable SRE alerts covering availability, errors, latency, load, memory, queues, the outbox and scheduled jobs. It is built by `npm run regenerate` from `prometheus.alert-rules.root.yaml` plus every module's `alerts.yaml`, and should not be edited by hand.

## Key elements
All rules sit in the group `api.rules`. The visible ones are:

- **ApiDown** (critical): `up{job="api"} == 0` for 1m.
- **WorkerDown** (critical): `up{job="worker"} == 0` for 1m. Without a worker, queued jobs wait while the API keeps answering.
- **HeldJobsStuck** (critical): `max by (channel)` of `queue_held_jobs_oldest_age_seconds` above 900s. A job held in the database while the broker was down has no TTL, so this signals that no worker is draining the channel.
- **ApiRestarting** (critical): more than 2 changes of `process_start_time_seconds` in 15m, which indicates a crash loop. `ApiDown` mutes it.
- **DependencyUnavailable**: one alert name with two rules based on `dependency_up`. The database rule is critical after 1m. The cache and queue rule is warning after 5m.
- **HighErrorRate** (warning): 5xx share of requests above 5% over 5m. Only 5xx counts; 4xx is deliberately excluded.
- **HighP95Latency** (warning): p95 of `http_request_duration_seconds_bucket` above 2s for 5m.
- **HighInFlightRequests** (warning): `http_requests_in_flight` above 100 for 2m.
- **HighHeapUsage** (warning): `nodejs_heap_size_used_bytes / nodejs_heap_size_limit_bytes` above 0.90 for 5m.
- **QueueJobsParked** (warning): `increase(queue_jobs_dead_lettered_total[15m]) > 0`.
- **OutboxEventsDead** (warning): `increase(outbox_events_dead_total[15m]) > 0`.
- **ScheduledJobStale** (warning): `time() - job_last_success_timestamp_seconds` exceeds the job's `job_stale_after_seconds`, for jobs whose threshold is a day or more. The default is 172800s when no threshold series exists.
- **ScheduledJobNeverSucceeded** (warning): a `job_last_run_timestamp_seconds` series with no matching success series, for 1h.
- A rule referencing `FrequentSweepStale` appears to follow. It handles jobs whose `staleAfter` is under a day, but the file is cut off before it.

## Relationships
- **`prometheus.alert-rules.root.yaml`** and each module's **`alerts.yaml`** (`src/modules/api-keys/alerts.yaml`, `src/modules/audit-logs/alerts.yaml`) are the sources. This file is their merged output.
- **`prometheus.alert-rules.test.yaml`** and **`prometheus.config.yaml`** are neighbors in the dependency graph. The visible content doesn't show how they interact with this file. The config presumably loads it, and the test file presumably tests the rules.

## Notes
- Edit the root file or a module's `alerts.yaml`, then run `npm run regenerate`.
- A comment says that while the database `DependencyUnavailable` alert fires, Alertmanager's `inhibit_rules` mute the alerts that are its consequence.
- `ScheduledJobStale` uses a fallback of 172800, which mirrors the code's `DEFAULT_STALE_AFTER_SECONDS`. The two must be changed together. A threshold of `none` is `+Inf`, so that job never fires.
- `HighHeapUsage` divides by the V8 limit, not the committed heap total. Against the total, the ratio sat near 0.97 on an idle process and the alert fired permanently.
- `ApiRestarting` assumes each API copy is scraped as its own target. Behind a balancer, `process_start_time_seconds` would jump between copies.
- `QueueJobsParked` and `OutboxEventsDead` have no threshold: any increase fires them.
- The rate-limit Redis is covered by `RateLimitStoreFallback`, not by `DependencyUnavailable`.
