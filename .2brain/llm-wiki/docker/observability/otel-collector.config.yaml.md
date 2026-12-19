---
source: docker/observability/otel-collector.config.yaml
source_sha256: 337e07af740009eb688228a6567ce48b7292d978f10d070c850a126ce4d2a82d
context_sha256: 330be5e7aedebb1e0a9a4e4c52258db23529dc05d118644f3a35888823b7262f
generated_at: 2026-12-19T10:28:10.542699+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/otel-collector.config.yaml

## Purpose
Configuration for the OpenTelemetry Collector, the telemetry gateway between the app and the observability backends. It receives OTLP traces from the app, forwards them to Tempo, and derives service-graph metrics from those spans so Prometheus can scrape them. It also exposes the collector's own internal metrics.

## Key elements
- **Receivers (`otlp`)**: HTTP on `0.0.0.0:4318`, which the app uses. Optional gRPC on `0.0.0.0:4317`.
- **Processor (`batch`)**: batches spans before export.
- **Connector (`service_graph`)**: pairs client and server spans to produce the `traces_service_graph_request_*` metrics. It uses latency histogram buckets from 0.01 to 10 seconds. Its store has `ttl: 10s` and `max_items: 10000`; `ttl` is how long a span waits for its pair before being dropped as unpaired.
- **Exporter `otlp_grpc/tempo`**: sends traces to `tempo:4317` with `tls.insecure: true`.
- **Exporter `prometheus`**: a pull endpoint on `0.0.0.0:8889` that serves the derived metrics.
- **`service.telemetry.metrics.readers`**: a pull reader that serves the collector's own metrics in Prometheus format on `0.0.0.0:8888`.
- **Pipelines**:
  - `traces`: `otlp` → `batch` → `otlp_grpc/tempo` and `service_graph`.
  - `metrics/servicegraph`: `service_graph` → `prometheus`.

## Relationships
- **`prometheus.app-scrape.yaml`**: the comments say Prometheus scrapes two targets from this collector. The `otel-collector-spanmetrics` job scrapes `:8889` (derived service-graph metrics). The `otel-collector` job scrapes `:8888` (collector internal metrics).
- **`tempo.config.yaml`**: Tempo is the trace backend. The collector exports to `tempo:4317` over the internal Docker network without TLS.

## Notes
- The `service.telemetry` block is required. Since collector v0.104 the internal telemetry endpoint defaults to `localhost:8888`, so Prometheus in another container is refused and the target stays DOWN. Binding to `0.0.0.0` fixes this.
- The `readers` / `pull` form is used because the older `address:` shorthand was removed in collector 0.162.
- Ports 8888 and 8889 are kept separate on purpose, so "collector health" and "derived metrics" are not one scrape target.
- Binding to `0.0.0.0` is acceptable because nothing in the compose stack is published outside the host.
- The `traces` pipeline sends every span to both Tempo and `service_graph`. The connector only counts spans and does not store them.
- The file's comments say the Grafana Tempo datasource's `serviceMap` setting (in `grafana.datasources.yaml`) queries the `traces_service_graph_request_*` series. Without the connector, the Service Graph tab is empty.
