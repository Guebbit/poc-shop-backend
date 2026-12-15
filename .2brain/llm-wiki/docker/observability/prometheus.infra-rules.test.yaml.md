---
source: docker/observability/prometheus.infra-rules.test.yaml
source_sha256: 1e9a0fc9f5f848d9a5327f9f435bb14c0d73b36034eae42d97f25dfab132cccf
context_sha256: db83a7a1427fa91acece8c0142daddb529caadafd3a1af3ab82ea7f5346b7d30
generated_at: 2026-12-14T09:55:11.497987+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.infra-rules.test.yaml

## Purpose
Unit tests for the alert rules in `prometheus.infra-rules.yaml`, executed with `promtool test rules`. The header comment says the CI `alert-rules` job (`github/workflows/ci.yml`) runs it. Each alert gets a firing case, and the two counter-based alerts also get a quiet case.

Run locally: `promtool test rules docker/observability/prometheus.infra-rules.test.yaml`

## Key elements
All tests use a 1m sample interval and a 1m global `evaluation_interval`.

- **Watchdog**: no input series. At 1m it fires with `severity: none` and the summary "Alerting pipeline heartbeat".
- **AlertmanagerNotificationsFailing**
  - Firing: `alertmanager_notifications_failed_total{integration="email"}` rises from 0 to 5 over the series. At 6m it expects a `warning` alert labelled `integration: email`.
  - Quiet: a flat series of 0 for 20 samples. At 15m it expects no alerts.
- **PrometheusRuleEvaluationFailures**
  - Firing: `prometheus_rule_evaluation_failures_total` for an `api.rules` rule group (the `rule_group` label value is a made-up path ending in `;api.rules`) rises the same way. At 6m it expects a `warning` alert carrying that `rule_group` label.
  - Quiet: a flat series of 0. At 15m it expects no alerts.
- **DiskAlmostFull** (`node_filesystem_avail_bytes` and `node_filesystem_size_bytes`, evaluated at 2h)
  - Low free space: `/` has 5 GB free of 100 GB (5 %) on ext4, and the alert fires.
  - Trend: `/data` starts at 70 % free but loses 100 MB per minute, and the alert fires. Its description says "will be full within 24 hours".
  - Quiet: `/` is steady at 50 % free, and `/run` is a tmpfs with 0 bytes free. Neither fires, so tmpfs is evidently excluded.

Firing cases assert `exp_labels` (severity plus the series' own labels) and the full `exp_annotations` summary and description text.

## Relationships
- Loads `prometheus.infra-rules.yaml` through `rule_files` (relative path, so both files are in the same directory). Alert names, labels and annotation text here have to match that file's rules exactly, or the tests fail.

## Notes
- Series are fed every minute, because a sample older than five minutes is stale and `for` needs the series present throughout (per the file's own comment).
- Values use promtool shorthand: `0x20` repeats a value, and `70000000000-100000000x120` steps down by 100 MB per sample.
- The `DiskAlmostFull` description reads "under 10 % free, or will be full within 24 hours at the rate of the last 6 hours". The tests cover the first condition with 5 % free and the second with the `/data` trend.
- The `rule_group` label value in the PrometheusRuleEvaluationFailures test is only test input; it does not correspond to the rule file under test.
