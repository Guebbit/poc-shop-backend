---
source: src/modules/observability/controllers/get-observability-metrics-overview.ts
source_sha256: bb6cdd516c85a12813ee371dbe6eab3f5a77b4d79b35be0f00a489934c9c649b
context_sha256: 3588e6cfa4171426c6fa5722882fc841d8aa5aedd23009b7259435a7c6f30fcd
generated_at: 2026-12-14T13:13:17.771686+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/controllers/get-observability-metrics-overview.ts

## Purpose
Express controller for `GET /observability/metrics/overview`. It gathers HTTP, auth, database, and process figures into one `ObservabilityMetricsSummary` and returns it through `successResponse`. Domain counters are read from the shared prom-client registry by metric name, not by import, so the observability module doesn't depend on the domains it reports on.

## Key elements
- `getObservabilityMetricsOverview(_request, response)` (exported): runs seven reads in parallel with `Promise.all`, builds the summary, and responds. Errors go to `.catch(catchAs(response, 'getObservabilityMetricsOverview'))`.
  - Reads: HTTP request counters, the in-flight gauge, latency percentiles, `auth_login_total`, `auth_signup_total`, `db_client_operation_duration_seconds`, and `observabilityService.readFigures()`.
- `readCounter(name)`: looks up a metric with `metricsRegistry.getSingleMetric(name)` and returns its `values`. A missing metric resolves to `[]`, so that row reports zero.
- `histogramCounts(values)`: keeps only samples whose `metricName` ends in `_count`. This leaves out bucket, `_sum`, and `+Inf` rows, which would inflate totals.
- `sumByLabels(values, filter)`: sums sample values whose labels match every key/value in `filter`.
- `MetricSample`: local interface for a sample (`value`, `labels`).

## Summary shape
- `http`: `totalRequests`, `totalErrors`, `errorRate` (0 when there are no requests), `inFlight`, and `latencyMs` with `p50` and `p95`.
- `auth`: `loginSuccess` and `loginFailure` (from `status` labels `success` and `failure`), and `signupSuccess`.
- `figures`: spread in only when `readFigures()` returns a value. It is absent otherwise, never `[]`.
- `database`: `queriesTotal`, and `errorsTotal` (samples with `outcome === 'error'`).
- `process`: `uptimeSeconds` and `memory` from `observabilityService.processSnapshot()`.
- `timestamp`: ISO string.

## Relationships
- `src/infrastructure/http/response.ts`: `successResponse` sends the result.
- `src/infrastructure/http/controller.ts`: `catchAs` handles errors.
- `src/infrastructure/observability/metrics-http.ts`: `httpInflightRequests` is the in-flight gauge.
- `src/infrastructure/observability/metrics-registry.ts`: `metricsRegistry` is where domain counters are looked up by name.
- `src/modules/observability/http-readback.ts`: `getHttpRequestCounters`, `getLatencyPercentiles`, and `sumMetricValues`.
- `src/modules/observability/services/index.ts`: `observabilityService` provides `readFigures()` and `processSnapshot()`.
- `src/types/index.ts` (`@types`): supplies the `ObservabilityMetricsSummary` type.
- `src/modules/observability/routes.ts` and `src/modules/observability/tests/unit/metrics-overview.support.ts` are listed as graph neighbors. The file itself doesn't show how they use the controller.

## Notes
- Counters are deliberately not imported. Deleting the `account` module should not break compilation here.
- An absent metric is a normal state, not an error. It means the owning module isn't in the build.
- Metric names (`auth_login_total`, `auth_signup_total`, `db_client_operation_duration_seconds`) are string literals. Renaming the counters elsewhere will silently produce zeros here.
- The `get()` result from prom-client is cast to `{ values?: ... }`, and only `values` is read.
