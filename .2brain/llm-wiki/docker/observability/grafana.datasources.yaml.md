---
source: docker/observability/grafana.datasources.yaml
source_sha256: f6ba9f74df9d28a1dc4aeaf3ca7e71c0de22bb41535843ea27654e80a3397c22
context_sha256: a75d99bca3405451c8ffe97f77a4d9127a7650996d87003a54805619b3310c32
generated_at: 2026-12-19T10:27:10.642103+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/grafana.datasources.yaml

## Purpose
Grafana datasource provisioning file (`apiVersion: 1`). It registers Tempo, Prometheus, and Loki on container start, so no manual UI setup is needed after a restart. It also wires the three together for trace-to-log, trace-to-metrics, and log-to-trace navigation.

## Key elements
- **Tempo** (`uid: tempo`, `http://tempo:3200`, default datasource): trace queries via proxy, using GET.
  - `serviceMap.datasourceUid: prometheus` reads service-graph metrics from Prometheus.
  - `tracesToLogsV2` jumps to Loki (`uid: loki`), filtering by trace ID but not span ID. Its `tags` entry maps span attribute `service.name` to the Loki stream label `service`.
- **Prometheus** (`uid: prometheus`, `http://prometheus:9090`): metrics and alert rule visualizations, using GET.
- **Loki** (`uid: loki`, `http://loki:3100`): log search. A `derivedFields` entry named `TraceID` matches `"trace_id":"(\w+)"` in log lines and links to the Tempo datasource using `$${__value.raw}`.

## Relationships
- `loki.config.yaml` configures the Loki server that the `http://loki:3100` URL points to.
- `grafana.dashboard-providers.yaml` is the sibling Grafana provisioning file. This file handles datasources and that one handles dashboards. Dashboards can reference the datasource UIDs defined here (`tempo`, `prometheus`, `loki`).

## Notes
- The `tags` mapping in `tracesToLogsV2` is required. Without it, Grafana falls back to its default labels (such as `service.name`) and builds `{service_name="api"}`. This stack never sets that label, so the panel opens empty with no error.
- The service-graph series are derived by the collector's servicegraph connector. This file only chooses which Prometheus to read them from.
- The comments say Alloy promotes the `service` label from the `service` field that Winston stamps on log records. Alloy also attaches the label to frontend telemetry.
- `trace_id` in the derived-field regex is the OpenTelemetry Logs Data Model name. The logger's field renaming doesn't apply to it.
- `$${__value.raw}` uses a doubled `$` so Grafana's provisioning doesn't expand it as an environment variable. Grafana then sees `${__value.raw}`.
- Datasource UIDs are fixed. Changing one here breaks the cross-references (`serviceMap`, `tracesToLogsV2`, `derivedFields`) and any dashboards that use it.
