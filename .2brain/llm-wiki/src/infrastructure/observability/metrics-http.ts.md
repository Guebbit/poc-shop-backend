---
source: src/infrastructure/observability/metrics-http.ts
source_sha256: 200464f5e96a9fd8178d1354080785e5d133a06c1e78909bef309706222adca0
context_sha256: 0c6c432bdc90c51443c0628fd3e6fb9843f5067a06c67bdcf3fa1d9e52ef56dc
generated_at: 2026-12-14T11:09:21.331553+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/metrics-http.ts

## Purpose
Defines and records the Prometheus HTTP request metrics: a request counter, a duration histogram, an error counter, and an in-flight gauge. These aggregate metrics serve dashboards and alerts, while traces answer per-request questions. This file only defines and records the metrics. The registry and `getPrometheusMetrics` live in `metrics-registry.ts`, and the read-back that turns these counters into the overview endpoint's JSON lives in the observability module's read-back.

## Key elements
- `httpRequestsTotal`: Counter labelled by method, route template and status code. It is the basis for rate and error ratio.
- `httpRequestDuration`: Histogram of request duration in seconds. Its labels are method and route only, with no `status_code`.
- `httpRequestErrorsTotal`: Counter for responses with status >= 400 (both 4xx and 5xx), using the same labels as `httpRequestsTotal`. The file notes `HighErrorRate` does not read it.
- `httpInflightRequests`: unlabelled Gauge of requests currently being processed.
- `UNMATCHED_ROUTE`: the `'unmatched'` label used when no route matched.
- `getRouteLabel(request)`: builds the route label from `routeTemplateOf(request)` plus `request.baseUrl`. It strips a trailing slash, except for the root `/`, and returns `unmatched` if there is no match. It must be read after routing, inside a `finish` listener.
- `recordRequestMetric({ method, route, statusCode, durationMs })`: increments the total counter, observes the duration (converted from ms to seconds), and increments the error counter when status >= 400. It is called once per response, on `finish`.
- `incrementInflight()` / `decrementInflight()`: adjust the in-flight gauge.

## Relationships
- Uses `metricsRegistry` from `metrics-registry.ts`. All four metrics register there.
- Builds each metric's definition from `counterConfig`, `gaugeConfig` and `histogramConfig` in `metric-config.ts`.
- Uses `routeTemplateOf` from `src/infrastructure/http/request.ts` to resolve the matched route template.
- The doc comment refers to a metrics middleware that calls `recordRequestMetric` and the inflight helpers. `src/infrastructure/http/middlewares/request-logger.ts` and `src/app/telemetry.ts` are neighbors in the graph, but the file content does not show which of them does this.
- The observability module's `http-readback.ts` and the overview controller `get-observability-metrics-overview.ts` read these counters back as JSON.
- Tests are in `tests/unit/infrastructure/observability/metrics-http.test.ts`. `http-readback.test.ts`, `telemetry.test.ts` and `ops-rules-schemas.test.ts` are also neighbors.

## Notes
- Cardinality is kept bounded on purpose. The `route` label is the matched Express template, never the raw request path, and unmatched requests all collapse to `unmatched`. prom-client never evicts series, so path-derived labels would grow the registry without bound.
- Each `incrementInflight()` must be paired with exactly one `decrementInflight()`, including on error and client-abort paths. A missed decrement makes the gauge drift upward permanently.
- Durations are recorded in seconds (the Prometheus base unit), but `recordRequestMetric` takes milliseconds.
- Label values are stringified, so `status_code` is passed as a string.
