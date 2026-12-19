---
source: docker/observability/prometheus.alert-rules.test.root.yaml
source_sha256: 8ddade2af941b4745b18af3b435fd213a98cb040067c3a8b15b58f3ff3cad533
context_sha256: e46cc705d1cd0cff917097f4177b1772b1b9b88129d3dc5c69b48601af47cc61
generated_at: 2026-12-19T10:28:42.364052+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.alert-rules.test.root.yaml

## Purpose
Unit tests for the alert rules in `prometheus.alert-rules.yaml`, run with `promtool test rules`. The header says CI runs them in the `alert-rules` job of its CI workflow (`ci.yml`). Each alert gets one firing case. The rules that are easy to get wrong also get a "quiet" case that expects no alert.

## Key elements
- **Setup**: `rule_files: prometheus.alert-rules.yaml`, `evaluation_interval: 1m`, then a list of `tests`. Each test has synthetic `input_series` and an `alert_rule_test` with `eval_time`, `alertname` and `exp_alerts`.
- **Availability alerts**:
  - `ApiDown` and `WorkerDown` fire as `critical` when `up` is 0. They stay quiet when `up` is 1.
  - `HeldJobsStuck` (`queue_held_jobs_oldest_age_seconds`) is quiet at 5m and fires as `critical` at 20m. The `channel` label is kept, and the `job` and `instance` labels are not.
- **Restarts and dependencies**:
  - `ApiRestarting` reads `process_start_time_seconds`. It fires on repeated restarts and stays quiet on a single restart (a deploy).
  - `DependencyUnavailable` is `critical` for `database` and `warning` for `queue`. It stays quiet when all dependencies are up, and also when the outage is shorter than the rule's `for`.
- **HTTP alerts**:
  - `HighErrorRate` is `warning`. It fires on 5xx traffic spread across routes and status codes, and stays quiet on a flood of 401, 404 and 429 responses.
  - `HighP95Latency` uses the `http_request_duration_seconds_bucket` histogram. It fires when two routes' requests land in the 5 s bucket, and stays quiet when they land in the 0.1 s bucket.
  - `HighInFlightRequests` fires on `http_requests_in_flight` at 150.
- **Scheduled jobs**:
  - `ScheduledJobNeverSucceeded` fires at 90m for a job with only a run series. It is quiet at 30m (the grace hour) and quiet when a success series exists.
  - `ScheduledJobStale` fires at 31d for a task with a stale success timestamp. This case uses `interval: 1d`.

## Relationships
- Loads `prometheus.alert-rules.yaml` through `rule_files`. Every `alertname`, label and annotation expected here must match that rules file.
- `prometheus.alert-rules.test.yaml` is the file named in the header's example `promtool test rules` command, and it covers the same rules file. The visible content doesn't say how it differs from this file.

## Notes
- Expected annotation text is matched exactly, so edits to rule summaries or descriptions in `prometheus.alert-rules.yaml` will break these tests.
- Some series values are written quoted (`'0x10'`) and others unquoted (`1x10`, `0+15x20`). These use promtool's expanding notation (`axb`, `a+bxc`).
- The `ScheduledJobStale` case assumes a 30-day lease retention. A success 31 days old counts as stale.
- The `ApiRestarting` description warns that each copy of the API must be scraped as its own target, because a balancer sends each scrape to a different copy.
