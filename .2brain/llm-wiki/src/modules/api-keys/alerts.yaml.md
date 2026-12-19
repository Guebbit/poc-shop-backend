---
source: src/modules/api-keys/alerts.yaml
source_sha256: 170ba4f560e69a680958f3d2e7947f441a0d62c9d02836cffebac6a22876cb99
context_sha256: 7c34555d4ab23f736f31e0138fc0154ecf93f088dce5de490f79945668af65e1
generated_at: 2026-12-19T11:20:01.662157+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/alerts.yaml

## Purpose
Defines the Prometheus alert rules owned by the api-keys module. According to the file's header, `npm run regenerate` joins these groups into `docker/observability/prometheus.alert-rules.yaml`. This file holds rules only. The header and any other groups belong to the root file.

## Key elements
- **Group `api-keys.rules`**: the only rule group in the file.
- **Alert `RevokedApiKeyUsed`**:
  - Expression: `sum(increase(security_events_total{event="security.api_key.revoked"}[15m])) > 0`.
  - Fires immediately (`for: 0m`) with `severity: warning`.
  - Meaning: a revoked key was presented with its real secret. A retired secret is still in circulation, or a leaked key was revoked too late. The secret was correct, so someone holds it.
  - Annotations: a `summary` and a `description` saying that whoever holds the key was not told it was revoked.

## Relationships
- `src/modules/api-keys/alerts.test.yaml` is the companion test file for these rules, going by the naming convention. Its contents aren't shown here.
- `src/modules/audit-logs/alerts.yaml` is the equivalent file for the audit-logs module. Per the header, `npm run regenerate` merges the module alert files into the same root rules file.
- `src/modules/api-keys/openapi.yaml` is a neighbor in the same module. This file doesn't reference it directly.

## Notes
- Any increase above zero in the 15-minute window triggers the alert. There is no threshold and no pending delay.
- The alert depends on the `security_events_total` metric carrying an `event` label with the value `security.api_key.revoked`.
- Don't edit the generated `docker/observability/prometheus.alert-rules.yaml` directly. Edit this file and regenerate.
