---
source: docker/observability/prometheus.alert-rules.test.root.yaml
<<<<<<< HEAD
source_sha256: 8ddade2af941b4745b18af3b435fd213a98cb040067c3a8b15b58f3ff3cad533
context_sha256: e94e7b7fbfc61b56e05b769fdfc9a50fe59f016a618db56a45e282874def930c
generated_at: 2026-12-15T05:51:33.032829+00:00
=======
generated_at: 2026-12-19T05:58:48.919191+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.alert-rules.test.root.yaml

## Purpose
<<<<<<< HEAD
A `promtool test rules` unit-test file for the Prometheus alert rules. It has one firing case per alert, plus "quiet" (no alert expected) cases for rules whose expressions are easy to get wrong. Those are the error-rate and p95 aggregations across series, the webhook rule that joins sides with differing labels, and the stale-job rules that read the `task` label. The header says CI runs it in an `alert-rules` job of its CI workflow.

## Key elements
- **`rule_files`**: loads `prometheus.alert-rules.yaml`. `evaluation_interval` is `1m`.
- **`tests`**: a list of cases. Each has `input_series` with synthetic values (`0x10`, `0+15x20`, etc.), and `alert_rule_test` entries with `eval_time`, `alertname`, and `exp_alerts` (labels and annotations, or `[]` for quiet).
- **Alerts covered in the visible portion**:
  - `ApiDown` and `WorkerDown`: `up` is 0, severity critical.
  - `HeldJobsStuck`: `queue_held_jobs_oldest_age_seconds` per channel. It is quiet at 5m and fires at 20m.
  - `ApiRestarting`: changes in `process_start_time_seconds`. A single restart (a deploy) stays quiet.
  - `DependencyUnavailable`: `dependency_up`. The database is critical and the queue is a warning. A short blip is quiet.
  - `HighErrorRate`: 5xx across routes. Client errors (404/401/429) stay quiet.
  - `ScheduledJobNeverSucceeded`: a run series with no success series. It is quiet inside the one-hour grace period and when a success series exists.
  - `ScheduledJobStale`: a success series last updated 31 days earlier, tested with a 1d interval.
  - `HighP95Latency`: histogram buckets across routes. It is quiet when latency is low.
  - `HighInFlightRequests`: `http_requests_in_flight` at 150, with summary "Too many in-flight requests (> 100)".

## Relationships
- `prometheus.alert-rules.root.yaml` is a graph neighbor, and this file is a test suite for alert rules. The file itself doesn't show how the two are linked.
- `prometheus.alert-rules.test.yaml` is a graph neighbor. The header's run command names this path (`promtool test rules docker/observability/prometheus.alert-rules.test.yaml`), and this file's content appears to be the same test suite.

## Notes
- Expected `exp_annotations` text must match the rule file exactly, so changing an alert's summary or description means updating the matching test.
- Some cases rely on the rule's `for` duration. One blip shorter than the `for` is deliberately quiet.
- The comments say `ApiRestarting` needs each copy scraped as its own target, because a balancer would make each scrape hit a different copy.
- The `ScheduledJobStale` comment ties the 31-day case to the 30-day lease retention, after which a TTL index reclaims the row and the series.
- Annotations in the cases point to `/observability/health` and `/observability/metrics` endpoints.
=======
Unit tests for the Prometheus alert rules, written for `promtool test rules`. The header comment says CI runs them in the `alert-rules` job of its CI workflow. Each alert gets a firing case. Rules whose expressions are easy to get wrong also get a quiet case: error rate and p95 (aggregate across series), the webhook rule (joins sides with differing labels), and the stale-job rules (read the `task` label).

## Key elements
- `rule_files`: loads `prometheus.alert-rules.yaml`. `evaluation_interval` is `1m`.
- `tests`: a list of cases. Each has an `interval`, synthetic `input_series`, and `alert_rule_test` entries (`eval_time`, `alertname`, `exp_alerts`).
- Alerts covered in the visible portion:
  - `ApiDown` and `WorkerDown`: fire when `up` is 0 (critical). They stay quiet when `up` is 1.
  - `HeldJobsStuck`: uses `queue_held_jobs_oldest_age_seconds` per `channel`. It is quiet at 5m and fires (critical) at 20m. The description refers to a 15-minute threshold.
  - `ApiRestarting`: fires on repeated `process_start_time_seconds` changes (critical). A single restart, treated as a deploy, stays quiet.
  - `DependencyUnavailable`: the `database` dependency gives critical and `queue` gives warning. It is quiet when all dependencies are up or the blip is shorter than the `for` duration.
  - `HighErrorRate`: fires on 5xx responses across routes (warning). It is quiet when only 4xx and 429 responses flood in.
  - `ScheduledJobNeverSucceeded`: a run series with no success series. It is quiet inside the grace hour and when a success series exists.
  - `ScheduledJobStale`: tested with a 1d interval and 31d eval time on `job_last_success_timestamp_seconds`.
  - `HighP95Latency`: fires from histogram buckets across routes. It is quiet when latency is low.
  - `HighInFlightRequests`: fires on `http_requests_in_flight` of 150 (warning).
- Each firing case asserts `exp_labels` (severity and identifying labels) and the exact `exp_annotations` summary and description text.

## Relationships
- `prometheus.alert-rules.root.yaml` and `prometheus.alert-rules.test.yaml` are the graph neighbors. This file's content matches the `prometheus.alert-rules.test.yaml` path named in its header comment. Its `rule_files` entry points at `prometheus.alert-rules.yaml`. I can't tell from this file alone how the `.root` variants relate to those.

## Notes
- Annotation text is asserted verbatim, so any wording change in the rules file breaks these tests.
- The header says to run `promtool test rules docker/observability/prometheus.alert-rules.test.yaml`. It names the non-`.root` path.
- Series values use promtool expansion notation (`0x10`, `0+15x20`, `1 1 0x10`).
- The stale-job test relies on a 30-day lease retention. The comment says the row and its series are reclaimed by a TTL index after that.
- Some alert descriptions point readers to `docker/crontab` and an ops reference doc for scheduled jobs.
>>>>>>> core
