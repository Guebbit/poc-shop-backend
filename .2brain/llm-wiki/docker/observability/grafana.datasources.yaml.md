---
source: docker/observability/grafana.datasources.yaml
source_sha256: f6ba9f74df9d28a1dc4aeaf3ca7e71c0de22bb41535843ea27654e80a3397c22
context_sha256: 7093d540a28dad0988c4cfcbc1304890ddfa9c33800cbfd4ef2b7a459fdc6ab6
generated_at: 2026-12-14T09:52:44.781019+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/grafana.datasources.yaml

## Purpose
Grafana datasource provisioning file. It declares the Tempo, Prometheus, and Loki datasources so Grafana connects to them automatically on every container start, with no manual UI setup.

## Key elements
- **Tempo** (`uid: tempo`, `http://tempo:3200`): the default datasource (`isDefault: true`), used for trace queries.
  - `serviceMap.datasourceUid: prometheus` reads service-graph metrics from Prometheus.
  - `tracesToLogsV2` links from a trace to Loki (`datasourceUid: loki`). It filters by trace ID, not span ID, and maps the span attribute `service.name` to the Loki stream label `service`.
- **Prometheus** (`uid: prometheus`, `http://prometheus:9090`): metrics and alert rule visualizations. It uses the GET HTTP method.
- **Loki** (`uid: loki`, `http://loki:3100`): structured log search.
  - A `derivedFields` entry named `TraceID` matches `"trace_id":"(\w+)"` in log lines. It turns the captured ID into a link to the Tempo datasource using `$${__value.raw}`.
- All three use `access: proxy` and are addressed by Docker service hostnames.

## Relationships
- **otel-collector.config.yaml**: the service-graph series that Tempo's `serviceMap` reads from Prometheus are derived by the collector's `servicegraph` connector. This file only says which Prometheus to read them from.
- **loki.app.rules.yaml**: both concern the Loki side of the stack. This file points Grafana at Loki, and the rules file defines Loki rules. The only link visible here is that shared backend.
- **grafana.dashboard-providers.yaml**: a sibling Grafana provisioning file. This one provisions datasources, and the other presumably provisions dashboards. Dashboards would refer to these datasources by `uid`.

## Notes
- The `uid` values (`tempo`, `prometheus`, `loki`) are referenced across datasources. Changing one breaks the `serviceMap`, `tracesToLogsV2`, and `derivedFields` links.
- The `tags` mapping in `tracesToLogsV2` is required. If it is omitted, Grafana falls back to default labels such as `service.name`. It would then build `{service_name="api"}`, a label this stack never sets, so the logs panel opens empty with no error.
- `service` is the label Alloy promotes from the `service` field Winston adds to each record. Alloy also attaches it to frontend telemetry. One mapping therefore covers both halves of a stitched trace.
- `trace_id` is the OpenTelemetry Logs Data Model field name. The regex expects it written exactly that way in JSON logs.
- The `$$` in `$${__value.raw}` escapes Grafana's provisioning env-var interpolation, so the literal `${__value.raw}` reaches Grafana.
