---
source: src/modules/audit-logs/alerts.yaml
source_sha256: 79e90424f6f0a4f2b83c0f21dfb26da463d4a9244306bf35f0a7e44cc196491a
context_sha256: 5b1037923efbc33957b1087fe4b1ca72f6d668385b32ab989fe3464000e8d01b
generated_at: 2026-12-14T12:12:35.931287+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/alerts.yaml

## Purpose
Defines the Prometheus alert rules owned by the audit-logs module. `npm run regenerate` joins these groups into the shared `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other groups belong to the root file.

## Key elements
- **Group `audit-logs.rules`**: the only group in the file.
- **Alert `AuditSinkFailing`**:
  - Expression: `increase(audit_sink_failures_total[5m]) > 0`.
  - Fires immediately (`for: 0m`).
  - Severity label: `critical`.
  - Summary: "Audit entries are not being persisted".
  - Description: points to `GET /observability/audit` as missing entries the log still has.

## Relationships
- **`docker/observability/prometheus.alert-rules.yaml`**: the generated aggregate. The regenerate step merges this file's groups into it.
- **`src/modules/audit-logs/alerts.test.yaml`**: the companion test file, which sits next to this one and is named for the same rules.

## Notes
- Edit this file, not the generated root file. Changes to the root file would be overwritten on the next regenerate.
- The comment in the file says the audit sink fails open on purpose. The sink keeps going when persistence fails, so `audit_sink_failures_total` is the only signal that the queryable trail has a hole.
- Because the rule uses `increase(...) > 0` with `for: 0m`, any single failure in the 5-minute window triggers a critical alert.
