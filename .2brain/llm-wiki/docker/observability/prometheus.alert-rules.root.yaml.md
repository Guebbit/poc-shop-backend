---
source: docker/observability/prometheus.alert-rules.root.yaml
source_sha256: 07195cc5d742a462cef38e09362ac886ef287d554e8549f63249c08dea7276cb
context_sha256: 9e8b0ec2c1a6e7b1ae905a6b090f7c3530a570dbd5e292b5b9a937d23f8f738c
generated_at: 2026-12-14T09:53:44.637032+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.alert-rules.root.yaml

## Purpose
Prometheus alert rules for the local API stack. Dashboards are visual; these rules define actionable SRE thresholds. They give starter coverage for availability, errors, latency, load, memory, queues, the outbox, and scheduled jobs. Everything is in one group, `api.rules`.

## Key elements
- **ApiDown** (critical): `up{job="api"} == 0` for 1m.
- **WorkerDown** (critical): `up{job="worker"} == 0` for 1m. Without it, queued jobs stall unnoticed because the API still answers.
- **HeldJobsStuck** (critical): `max by (channel) (queue_held_jobs_oldest_age_seconds) > 900`. A job held in the database while the broker was down is not being drained. It catches a worker that answers scrapes but takes nothing, which `WorkerDown` cannot see.
- **ApiRestarting** (critical): `changes(process_start_time_seconds{job="api"}[15m]) > 2`, with no `for` wait. It catches crash loops that restart faster than `ApiDown`'s 1m wait.
- **DependencyUnavailable**: one alert name defined as two rules, based on the app's own `dependency_up` gauge.
  - Database: critical, 1m.
  - Cache or queue: warning, 5m.
- **HighErrorRate** (warning): 5xx ratio over 5% for 5m. It counts 5xx only; 4xx are deliberately excluded.
- **HighP95Latency** (warning): `histogram_quantile(0.95, …)` over 2s for 5m.
- **HighInFlightRequests** (warning): `http_requests_in_flight > 100` for 2m.
- **HighHeapUsage** (warning): `nodejs_heap_size_used_bytes / nodejs_heap_size_limit_bytes > 0.90` for 5m.
- **QueueJobsParked** (warning): `increase(queue_jobs_dead_lettered_total[15m]) > 0`.
- **OutboxEventsDead** (warning): `increase(outbox_events_dead_total[15m]) > 0`.
- **ScheduledJobStale** (warning): `time() - job_last_success_timestamp_seconds` against the job's own `job_stale_after_seconds`, for jobs whose threshold is a day or more.
- **ScheduledJobNeverSucceeded** (warning): `job_last_run_timestamp_seconds unless on (task) job_last_success_timestamp_seconds`, for 1h.
- A rule for jobs with a `staleAfter` under a day (`FrequentSweepStale`, per the comments) follows in the file. The visible content cuts off partway through its comment.

## Relationships
- `prometheus.app-scrape.yaml` is the likely source of the `api` and `worker` scrape jobs that `up{job=...}` and the app metrics depend on. The comments say each app copy should be scraped as its own target, because `ApiRestarting` breaks when scrapes go through a balancer.
- `prometheus.alert-rules.test.root.yaml` and `prometheus.alert-rules.yaml` are neighbors in the graph. The test file is presumably a rule-unit-test file for these alerts. The page does not show how `prometheus.alert-rules.yaml` relates to this root file.

## Notes
- `ApiDown` mutes `ApiRestarting`, according to the comments. The comments also say Alertmanager's `inhibit_rules` mute the consequence alerts while the database `DependencyUnavailable` fires.
- Rate-limit Redis failures are not covered here. The comments assign them to `RateLimitStoreFallback`.
- `ScheduledJobStale` falls back to 172800 seconds (2 days) when a job has no threshold series. This must be kept in sync with `DEFAULT_STALE_AFTER_SECONDS` in the code. A threshold of `none` is `+Inf` and never fires.
- `HighHeapUsage` uses the V8 heap limit as its denominator, not the committed heap total. The total made the ratio sit near 0.97 on an idle process, so the alert fired constantly.
- The `QueueJobsParked` and `OutboxEventsDead` alerts have no threshold beyond "above zero". Nothing else reads dead-letter queues or dead outbox rows.
- The queue-parked alert description points to the RabbitMQ management UI for inspection and replay.
- `ScheduledJobNeverSucceeded` uses `for: 1h` so a lease-guarded job's first run can record its success before the alert fires.
