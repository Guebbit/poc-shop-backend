---
source: src/modules/api-keys/alerts.test.yaml
source_sha256: c6b584096bcebceb67a5a47e0110444a257be7e562e20065b9817d8f6ec4e42c
context_sha256: e84600bcaa7cad2429d627759ca64194321e7e2f12bd9db5f24d3d98e91a0123
generated_at: 2026-12-14T12:07:04.236360+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/alerts.test.yaml

## Purpose
Promtool-style unit test cases for the alert rules defined in `src/modules/api-keys/alerts.yaml`. Its header comment says it is joined into `docker/observability/prometheus.alert-rules.test.yaml` by `npm run regenerate`. It holds test cases only, because `rule_files` and the evaluation interval belong to that root file.

## Key elements
- **`tests` list** with a single case at a `1m` interval.
- **`input_series`**: `security_events_total{event="security.api_key.revoked"}` with values `0 0 1 1 1 1`. The counter goes from 0 to 1 at the third sample.
- **`alert_rule_test`**: evaluates at `5m` and expects the `RevokedApiKeyUsed` alert to fire.
- **Expected alert**:
  - Label `severity: warning`.
  - Annotation `summary`: "A revoked API key was presented with its real secret".
  - Annotation `description`: "security.api_key.revoked fired in the last 15 minutes — whoever holds the key was not told it was revoked."

## Relationships
- Tests the `RevokedApiKeyUsed` alert in `src/modules/api-keys/alerts.yaml`. The expected labels and annotations must match that rule's output.

## Notes
- Don't add `rule_files` or a global interval here. The root file supplies them.
- The merged file is generated (per the header comment), so edit this source file and rerun `npm run regenerate` instead of editing the output.
- If the alert's wording or severity changes in `alerts.yaml`, update the expected annotations and labels here to match.
