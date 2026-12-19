---
source: src/modules/audit-logs/alerts.yaml
source_sha256: 79e90424f6f0a4f2b83c0f21dfb26da463d4a9244306bf35f0a7e44cc196491a
context_sha256: cb21c214a9294e6252b2be9f8fd83e980db7067b08a6674cb0d5194c494b1df8
generated_at: 2026-12-19T11:20:53.543784+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/alerts.yaml

## Purpose
Defines the Prometheus alert rules owned by the audit-logs module. Per its header comment, `npm run regenerate` joins these groups into `docker/observability/prometheus.alert-rules.yaml`. The file contains rules only. The generated file's header and any other groups belong to the root.

## Key elements
- **Group `audit-logs.rules`**: the only group in the file.
- **Alert `AuditSinkFailing`**:
  - Expression: `increase(audit_sink_failures_total[5m]) > 0`.
  - Fires immediately (`for: 0m`) with `severity: critical`.
  - Summary: "Audit entries are not being persisted".
  - Description: the counter rose in the last 5 minutes, so `GET /observability/audit` is missing entries that the log has.

## Relationships
- `src/modules/audit-logs/alerts.test.yaml` is the companion test file for these rules. Its name and location suggest it holds the tests, but its contents aren't shown here.
- `src/modules/api-keys/alerts.yaml` is a sibling module's alert file. It follows the same per-module pattern and is presumably merged by the same regenerate step.

## Notes
- The sink deliberately fails open. This counter is therefore the only signal that the queryable audit trail has a gap, even though the log still has the entry.
- Edit alerts here, not in the generated `docker/observability/prometheus.alert-rules.yaml`. Rerun `npm run regenerate` afterward.
- Because `for: 0m` is set, any single failure in the 5-minute window triggers the alert.
