---
source: src/modules/audit-logs/alerts.test.yaml
source_sha256: 12e922f9ffdda5eecfbdf0cb7ded3c64e832322fd61f5fae308e10d973ec6f21
context_sha256: 467096027432cbd11d954d85cdfac951cd81bd1868a104f2006ce84415474c8d
generated_at: 2026-12-14T12:12:31.861743+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/alerts.test.yaml

## Purpose
Promtool-style unit test cases for the `AuditSinkFailing` alert rule defined in `src/modules/audit-logs/alerts.yaml`. The file holds cases only. `npm run regenerate` joins it into `docker/observability/prometheus.alert-rules.test.yaml`. That root file supplies `rule_files` and the interval.

## Key elements
- **`tests` list**: one test case with a 1m evaluation interval.
- **`input_series`**: `audit_sink_failures_total` with values `0 0 1 1 1 1`. The counter goes from 0 to 1 at the third sample and then stays flat.
- **`alert_rule_test`**: at `eval_time: 5m`, `AuditSinkFailing` is expected to fire with:
  - label `severity: critical`
  - summary: "Audit entries are not being persisted"
  - description: "audit_sink_failures_total increased in the last 5 minutes — GET /observability/audit is missing entries the log has."

## Relationships
- Tests the `AuditSinkFailing` rule in `src/modules/audit-logs/alerts.yaml`. The expected labels and annotations must match that rule's definition.

## Notes
- Don't add `rule_files` or a global interval here. The generated root file owns them.
- The `\u2014` escape in the description is an em dash. The string has to match the rule's annotation exactly.
- Only the firing case is covered. There is no case where the alert stays quiet.
