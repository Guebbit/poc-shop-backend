---
source: src/modules/observability/alerts.test.yaml
source_sha256: 86216b90623993200232867d8f4d80c2e1e7975ca30415da6775aa30d51c2cdc
context_sha256: d8d516e637ed8aeb0dd3aa1b5380ca205d1b53dcc005cc25b080b0d41531d078
generated_at: 2026-12-14T13:12:38.148412+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/alerts.test.yaml

## Purpose
Promtool-style unit tests for the alert rules in `src/modules/observability/alerts.yaml`. The file holds test cases only. Per its header comment, `npm run regenerate` joins it into `docker/observability/prometheus.alert-rules.test.yaml`. The root file owns `rule_files` and the interval.

## Key elements
- `tests` list with one case, evaluated at `interval: 1m`.
- `input_series`: `security_events_total{event="security.metrics_token.invalid"}` with values `0 0 1 1 1 1`. The counter goes from 0 to 1 at the third sample.
- `alert_rule_test`: at `eval_time: 5m`, it expects the `MetricsTokenGuessed` alert to fire.
  - Expected labels: `severity: warning`.
  - Expected annotations:
    - `summary`: "The metrics endpoint received a wrong bearer token".
    - `description`: "security.metrics_token.invalid fired in the last 15 minutes. If it is your own scraper, its token is stale."

## Relationships
- Tests the `MetricsTokenGuessed` rule in `src/modules/observability/alerts.yaml`. The expected labels and annotations must match that rule's output.
- It is a fragment. The `npm run regenerate` step combines it into the generated file under `docker/observability/`.

## Notes
- Do not add `rule_files` or a global interval here. The generated root file supplies them.
- If you change the rule's severity, summary or description text in `alerts.yaml`, update this test to match. The annotation strings are compared as written.
