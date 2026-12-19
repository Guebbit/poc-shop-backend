---
source: docker/observability/loki.app.rules.yaml
source_sha256: 6bdbc46faa42d34e57fef561a7d277da33f505b614b402d0bc6b3404113889a7
context_sha256: e0bba4a2949ea4db9731e3ec4afb8f158900f4ab9868a495a80964f919cb577d
generated_at: 2026-12-19T10:27:33.060618+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/loki.app.rules.yaml

## Purpose
Loki ruler rule file that raises a warning when any backend process logs too many error lines. It covers the API, the workers and the cron container with one alert. These processes ship their logs through Alloy, using the compose profile `logs`, or `observability` locally.

## Key elements
- **Group `app-errors`** holds a single rule.
- **Alert `BackendErrorLogs`**:
  - Expression: `sum by (service) (count_over_time({level="error", service=~".+"} [15m])) > 5`. It fires per `service` when there are more than 5 error lines in 15 minutes.
  - `for: 0m`, so it fires as soon as the threshold is crossed.
  - Label `severity: warning`.
  - Annotations: the `summary` gives the service name and the error-line count. The `description` gives a LogQL query for reading the lines and mentions the `code.filepath` and `code.lineno` fields on error lines.
- **Selector `service=~".+"`** excludes other JSON lines that have a `level` but no service.

## Relationships
- `docker/observability/loki.config.yaml`: the Loki ruler evaluates this file. Firing alerts go to the Alertmanager named in that config.
- `compose.production.yaml`: the comments tie the logs to the compose profiles (`logs`, or `observability` locally). This file does not reference the compose file directly.

## Notes
- The `level` and `service` labels are set by the log shipper (Alloy) from the app's own JSON log line. `service` is the logger's service name.
- The threshold is 6 or more lines in 15 minutes. A failing request writes two error lines, one for the failure and one for the request log's 5xx line. So the alert fires at roughly three failures in 15 minutes. The comments say to tune it to your traffic.
- Routing is by severity, so these alerts reach the same receivers as the other warnings.
