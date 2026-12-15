---
source: docker/observability/prometheus.alert-rules.test.root.yaml
generated_at: 2026-12-14T09:53:58.614010+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.alert-rules.test.root.yaml

## Purpose
A `promtool test rules` unit-test suite for the Prometheus alert rules. It gives each alert one firing case, plus "quiet" cases for rules whose expressions are easy to get wrong. Those are the error rate and p95 (which aggregate across series), the webhook rule (which joins sides with differing labels), and the stale-job rules (which read the `task` label).

## Key elements
- **`rule_files`**: loads `prometheus.alert-rules.yaml`. `evaluation_interval` is 1m.
- **`tests`**: a list of cases. Each has `input_series` with synthetic values, an `alert_rule_test` evaluated at an `eval_time`, and either `exp_alerts` (expected labels and annotations) or `[]` for no alert.
- **Alerts covered in the visible part**:
  - `ApiDown` and `WorkerDown`: `up` is 0 for the `api` and `worker` jobs, with a healthy case for each.
  - `HeldJobsStuck`: `queue_held_jobs_oldest_age_seconds` series from both the api and worker jobs fire one alert per `channel` label (`worker.email.urgent`). It does not fire at 5m but fires at 20m.
  - `ApiRestarting`: `process_start_time_seconds` changes several times, which is a crash loop. A single restart is a quiet case (a deploy).
  - `DependencyUnavailable`: `dependency_up` is 0 for the `database` (critical) or the `queue` (warning). Quiet cases are a healthy dependency and a short blip.
  - `HighErrorRate`: 5xx across multiple routes fires. A flood of 404, 401 and 429 responses does not.
  - `ScheduledJobNeverSucceeded`: a run timestamp with no success series fires at 90m. It stays quiet at 30m (grace hour) and when a success series exists.
  - `ScheduledJobStale`: a success timestamp of 0 evaluated at 31d fires, on a 1d interval.
  - `HighP95Latency`: slow buckets across two routes fire. Fast buckets stay quiet.
  - `HighInFlightRequests`: `http_requests_in_flight` of 150 fires a warning.

## Relationships
- `prometheus.alert-rules.root.yaml` is a sibling in the same directory. This file's `rule_files` entry points at `prometheus.alert-rules.yaml`, so the content shown does not confirm that the two are directly linked.
- `prometheus.alert-rules.test.yaml` is the same kind of test file. The header comment names it as the one to run: `promtool test rules docker/observability/prometheus.alert-rules.test.yaml`.

## Notes
- Expected annotations are matched exactly, so any wording change in a rule's `summary` or `description` breaks the test.
- Several descriptions point to `docs/reference/ops.md#scheduled-jobs`, `docker/crontab` and `/observability/health`.
- The `ScheduledJobStale` case relies on the 30-day lease retention, after which the TTL index reclaims the row and its series.
