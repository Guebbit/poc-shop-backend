---
source: docker/observability/prometheus.alert-rules.test.root.yaml
source_sha256: 8ddade2af941b4745b18af3b435fd213a98cb040067c3a8b15b58f3ff3cad533
context_sha256: e94e7b7fbfc61b56e05b769fdfc9a50fe59f016a618db56a45e282874def930c
generated_at: 2026-12-15T05:51:33.032829+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.alert-rules.test.root.yaml

## Purpose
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
