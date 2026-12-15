---
source: docker/observability/otel-collector.config.yaml
source_sha256: 337e07af740009eb688228a6567ce48b7292d978f10d070c850a126ce4d2a82d
context_sha256: d3ff6a1c1e8cbbf06185081a437934c3a44c578bff715ed67fe54e0f9e475d94
generated_at: 2026-12-14T09:53:25.559856+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/otel-collector.config.yaml

## Purpose
Configuration for the OpenTelemetry Collector, which acts as the telemetry gateway between the app and the observability backends in the local Docker stack. It receives OTLP traces from the app, forwards them to Tempo, and also derives service-graph metrics from those spans for Prometheus to scrape.

## Key elements
- **`receivers.otlp`**: OTLP ingest on `0.0.0.0:4318` (HTTP, used by the app) and `0.0.0.0:4317` (gRPC, optional for other clients/tools).
- **`processors.batch`**: batches spans before export.
- **`connectors.service_graph`**: pairs client and server spans to produce the `traces_service_graph_request_*` metrics. Config: latency histogram buckets from 0.01 to 10, and a `store` with `ttl: 10s` and `max_items: 10000` for unpaired spans.
- **`exporters.otlp_grpc/tempo`**: sends traces to `tempo:4317` with `tls.insecure: true`.
- **`exporters.prometheus`**: pull endpoint on `0.0.0.0:8889` that serves the derived metrics.
- **`service.telemetry.metrics.readers`**: a pull reader that serves the collector's own internal metrics in Prometheus format on `0.0.0.0:8888`.
- **`service.pipelines.traces`**: `otlp` → `batch` → `[otlp_grpc/tempo, service_graph]`.
- **`service.pipelines.metrics/servicegraph`**: `service_graph` → `prometheus`, with no processors.

## Relationships
- **`tempo.config.yaml`**: Tempo is the trace backend. The `otlp_grpc/tempo` exporter targets `tempo:4317` on the Docker network.
- **`prometheus.app-scrape.yaml`**: defines the scrape jobs for this collector. `otel-collector-spanmetrics` scrapes the `:8889` service-graph endpoint. `otel-collector` scrapes the internal telemetry on `:8888`.
- **`grafana.datasources.yaml`**: its Tempo datasource `serviceMap` setting points at Prometheus and expects the `traces_service_graph_request_*` series. This file's `service_graph` connector is what produces them.

## Notes
- Without the `service_graph` connector, the Grafana Service Graph tab renders empty with no error.
- The `service.telemetry` block is required. Since collector v0.104 the internal telemetry endpoint defaults to `localhost:8888`, which Prometheus cannot reach from another container. Without the override the scrape target sits DOWN.
- The `readers` form is used because the `address:` shorthand was removed in collector 0.162.
- The derived-metrics port (8889) is kept separate from the internal telemetry port (8888). This keeps "is the collector healthy" and "what did it derive" as separate scrape targets.
- Both exporters on the traces pipeline receive every span. Tempo stores them, while `service_graph` only counts them and discards them.
- Binding to `0.0.0.0` is acceptable because nothing in the compose stack is published outside the host.
