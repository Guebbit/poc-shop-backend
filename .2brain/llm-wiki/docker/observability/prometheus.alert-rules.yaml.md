---
source: docker/observability/prometheus.alert-rules.yaml
source_sha256: 315ddbb5bea88cd7568b800b6e0780af9da86d3b49293e2d6efeea3af44eede6
context_sha256: 1efd5834bf7865c20470faf11f3d154ef9095f782a0ffd413c8708b05fc10e31
generated_at: 2026-12-19T10:29:12.885743+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.alert-rules.yaml

## Purpose
Prometheus alert rules for the local API stack. They turn the dashboards into actionable SRE thresholds covering availability, errors, latency, load, memory, queues, the outbox and scheduled jobs. The file is generated, so don't edit it by hand.

## Key elements
All rules sit in the `api.rules` group. The visible ones are:

- **ApiDown** (critical): `up{job="api"} == 0` for 1m.
- **WorkerDown** (critical): `up{job="worker"} == 0` for 1m. Without a worker, queued jobs wait and the API keeps answering.
- **HeldJobsStuck** (critical): `max by (channel) (queue_held_jobs_oldest_age_seconds) > 900`. It catches a worker role that is gone or stuck, which `WorkerDown` can't see.
- **ApiRestarting** (critical): more than 2 `process_start_time_seconds` changes in 15m, meaning a crash loop. `ApiDown` mutes it.
- **DependencyUnavailable**: one alert name with two rules, split by severity.
  - Critical when `dependency_up{dependency="database"} == 0` for 1m.
  - Warning when the cache or queue is down for 5m.
- **HighErrorRate** (warning): 5xx share of requests above 5% for 5m. It counts 5xx only, so client 4xx errors don't trigger it.
- **HighP95Latency** (warning): p95 above 2s for 5m.
- **HighInFlightRequests** (warning): `http_requests_in_flight` above 100 for 2m.
- **HighHeapUsage** (warning): heap used divided by `nodejs_heap_size_limit_bytes` above 0.90 for 5m.
- **QueueJobsParked** (warning): `increase(queue_jobs_dead_lettered_total[15m]) > 0`.
- **OutboxEventsDead** (warning): `increase(outbox_events_dead_total[15m]) > 0`.
- **ScheduledJobStale** (warning): `time() - job_last_success_timestamp_seconds` exceeds the job's `job_stale_after_seconds`. It covers jobs whose threshold is a day or more.
- **ScheduledJobNeverSucceeded** (warning): `job_last_run_timestamp_seconds unless on (task) job_last_success_timestamp_seconds` for 1h. It covers jobs that have run but never succeeded.
- A further rule, `FrequentSweepStale`, is referenced for jobs with a threshold under a day. Its definition is not visible in this excerpt.

## Relationships
- **`prometheus.alert-rules.root.yaml`**: the header says this file is generated from it plus every module's alert definitions. Edit those and run `npm run regenerate`.
- **`prometheus.alert-rules.test.yaml` and `prometheus.alert-rules.test.root.yaml`**: the matching test pair for these rules. The test file is presumably generated from the test root file in the same way. The visible content doesn't confirm this.
- **`docs/modules/account-sessions.md`**: a linked doc in the graph. The visible content doesn't show how the two connect.

## Notes
- **Default threshold:** `ScheduledJobStale` falls back to 172800s (2 days) when a job has no threshold series. This must stay in sync with `DEFAULT_STALE_AFTER_SECONDS` in the code. A threshold of `none` is `+Inf`, so that job never fires.
- **Heap ratio:** the heap alert uses the V8 limit rather than the committed total, because against the total the ratio sits near 0.97 on a healthy idle process and would fire permanently.
- **Immediate alerts:** the parked-job, dead-outbox and restart rules use `for: 0m`, so any occurrence fires.
- **Scrape targets:** `ApiRestarting` assumes each API copy is scraped as its own target. Through a balancer, `process_start_time_seconds` jumps between copies.
- **Rate-limit Redis:** it is covered by `RateLimitStoreFallback`, not by `DependencyUnavailable`.
- **Database outage:** while the database alert fires, Alertmanager mutes the alerts that follow from it.
