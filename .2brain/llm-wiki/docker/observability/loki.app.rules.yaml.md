---
source: docker/observability/loki.app.rules.yaml
source_sha256: 6bdbc46faa42d34e57fef561a7d277da33f505b614b402d0bc6b3404113889a7
context_sha256: dfdbb3f30695aa870028388a83aef5babd1ed85adeaaa437420af166fc3a8417
generated_at: 2026-12-14T09:53:07.556402+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/loki.app.rules.yaml

## Purpose
Loki ruler alert rules that fire when the backend logs too many error lines. It reads the container logs that Alloy ships (compose profile `logs`, or `observability` locally). Alerts go to the Alertmanager named in Loki's config, routed by severity, so they reach the same receivers as other warnings.

## Key elements
- **Group `app-errors`**: the only rule group.
- **Alert `BackendErrorLogs`**:
  - Expression: `sum by (service) (count_over_time({level="error", service=~".+"} [15m])) > 5`.
  - `for: 0m`, so it fires as soon as the threshold is crossed.
  - Label: `severity: warning`.
  - Annotations: `summary` gives the service name and error-line count; `description` gives a LogQL query (`{level="error", service="<service>"}`) and notes that error lines carry `code.filepath` and `code.lineno`.
- **Selector**: `level` and `service` are labels set by Alloy's logs config from the app's JSON log line. `service` is the logger's `service.name`, and the API, workers and cron container each write their own. `service=~".+"` excludes other JSON lines that only have a `level`.

## Relationships
- **`alertmanager.config.template.yaml`**: the receiving end. The rule's `severity: warning` label is what the Alertmanager routing uses to pick receivers.
- **`grafana.datasources.yaml`**: nothing in this file references it. The description's query is meant to be run in Loki, which is presumably the Grafana-provisioned datasource.
- **`github/workflows/ci.yml`**: no interaction is visible in this file.

## Notes
- The threshold is more than 5 lines in 15 minutes, per service. A failing request writes two error lines (the failure and the request log's 5xx line), so 6 lines is about three failures. The file says to tune it to your traffic.
- Because the rule is `sum by (service)`, each service alerts independently.
