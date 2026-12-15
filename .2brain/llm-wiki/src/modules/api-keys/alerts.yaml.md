---
source: src/modules/api-keys/alerts.yaml
source_sha256: 170ba4f560e69a680958f3d2e7947f441a0d62c9d02836cffebac6a22876cb99
context_sha256: 53de441c79b894dddf059fb1c55577931a81f1c95b389866bf64298ef98d4aa7
generated_at: 2026-12-14T12:07:10.081687+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/alerts.yaml

## Purpose
Defines the Prometheus alert rules owned by the api-keys module. `npm run regenerate` joins these groups into the root `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other groups belong to the root file.

## Key elements
- **Group `api-keys.rules`**: the only group in the file.
- **Alert `RevokedApiKeyUsed`**:
  - **Expression:** `sum(increase(security_events_total{event="security.api_key.revoked"}[15m])) > 0`. It fires when that event count rises at all over a 15-minute window.
  - **Delay:** `for: 0m`, so it fires immediately.
  - **Severity:** `warning`.
  - **Meaning:** a revoked key was presented with its real secret. The secret was correct, so someone still holds it. The cause is either a retired secret still in circulation or a leaked key that was revoked too late.
  - **Annotations:** `summary` and `description`. The description says the holder was not told the key was revoked.

## Relationships
- **`docker/observability/prometheus.alert-rules.yaml`**: the generated output. `npm run regenerate` merges this file's groups into it.
- **`src/modules/api-keys/alerts.test.yaml`**: the companion test file for these rules.

## Notes
- Edit the rules here, not in the generated root file. Changes made in the root file would presumably be overwritten on the next regenerate.
- The alert depends on the `security_events_total` metric carrying an `event` label. Its value `security.api_key.revoked` must match what the application emits.
