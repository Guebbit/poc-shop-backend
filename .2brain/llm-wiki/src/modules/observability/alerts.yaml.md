---
source: src/modules/observability/alerts.yaml
source_sha256: 5ff1e7e8d3c80cf0aee9c31027bd129ee0fa7199c90ec032aec926b80db6d887
context_sha256: 8fc7581b561b18d0ac1f4bef28ad725918911c41ea0b22e6a466cfe5305bd55b
generated_at: 2026-12-14T13:12:46.396851+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/alerts.yaml

## Purpose
Defines the observability module's Prometheus alert rules. `npm run regenerate` joins this file's groups into `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other groups belong to the root file.

## Key elements
- **Group `observability.rules`**: the only rule group in the file.
- **Alert `MetricsTokenGuessed`**:
  - Expression: `sum(increase(security_events_total{event="security.metrics_token.invalid"}[15m])) > 0`.
  - Fires when the metrics endpoint saw at least one wrong bearer token in the last 15 minutes.
  - `for: 0m`, so it fires immediately.
  - Severity label: `warning`.
  - Its description says that if the sender is your own scraper, its token is stale.

## Relationships
- `src/modules/observability/alerts.test.yaml` is the companion test file for these rules.

## Notes
- The file's header comment says `npm run regenerate` joins its groups into `docker/observability/prometheus.alert-rules.yaml`. That generated file is not a graph neighbor.
- The rule depends on the `security_events_total` counter and its `event` label, which the application must export.
- The comment in the file says Prometheus holds the token, so any other sender is guessing it. A stale scraper token also triggers the alert.
