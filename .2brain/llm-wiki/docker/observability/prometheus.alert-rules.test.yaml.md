---
source: docker/observability/prometheus.alert-rules.test.yaml
source_sha256: 0f1d06ae93bca6c2f49f8f0b8eb0578b7de4ffec285ae5bf0e1a1235f8169420
context_sha256: 35422eb94495fb48bd4aaa5211b8adc36b86f1e8cf785ecb202827dfd71e7778
generated_at: 2026-12-19T10:28:55.197197+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.alert-rules.test.yaml

## Purpose
Unit tests for the Prometheus alert rules in `prometheus.alert-rules.yaml`, run with `promtool test rules`. It is a generated file, produced by `npm run regenerate` from `prometheus.alert-rules.test.root.yaml` plus every module's test file. Edit those sources and regenerate; don't edit this file directly. CI runs it in the `alert-rules` job of `github/workflows/ci.yml`.

## Key elements
- **`rule_files`** points at `prometheus.alert-rules.yaml`. The global `evaluation_interval` is `1m`.
- **`tests`** is a list of cases. Each has synthetic `input_series`, an `alert_rule_test` with an `eval_time`, and the expected `exp_alerts` (labels and annotations) or `[]` for a quiet case.
- Alerts covered in the visible part:
  - `ApiDown` and `WorkerDown`: fire when `up` is 0, and stay quiet when it is 1.
  - `HeldJobsStuck`: fires per `channel` for `queue_held_jobs_oldest_age_seconds`. It has not fired at 5m and has fired at 20m.
  - `ApiRestarting`: fires on repeated changes in `process_start_time_seconds`. A single restart (a deploy) stays quiet.
  - `DependencyUnavailable`: severity is `critical` for the database and `warning` for the queue. A brief blip shorter than the `for` duration stays quiet, as does a healthy dependency.
  - `HighErrorRate`: fires when 5xx responses are more than 5% of requests, aggregated across routes. It stays quiet for a flood of 404, 401 and 429 responses.
  - `ScheduledJobNeverSucceeded`: fires when a run series exists but no success series, after a one-hour grace period.
  - `ScheduledJobStale`: tested with a 1d interval, firing when the last success was 31 days ago.
  - `HighP95Latency`: fires on histogram buckets summed across routes, and stays quiet when latency is fast.
  - `HighInFlightRequests`: fires on `http_requests_in_flight` at 150. Its case is cut off in the visible content.

## Relationships
- Tests the alerts defined in `prometheus.alert-rules.yaml`. Its expected labels, summaries and descriptions must match that file.
- Generated from `prometheus.alert-rules.test.root.yaml` (the root template) plus per-module test files. Changes belong in those sources.

## Notes
- The header says there is one firing case per alert. Quiet cases are added only for rules whose expressions are easy to get wrong:
  - the error rate and p95, which aggregate across series;
  - the webhook rule, which joins sides whose labels differ;
  - the stale-job rules, which read the `task` label.
- Run it locally with `promtool test rules docker/observability/prometheus.alert-rules.test.yaml`.
- Because annotation text is asserted verbatim, any wording change in an alert's annotations requires updating the test sources and regenerating.
