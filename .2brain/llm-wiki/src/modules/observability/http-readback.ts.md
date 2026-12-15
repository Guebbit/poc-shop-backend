---
source: src/modules/observability/http-readback.ts
source_sha256: 75dcb9713a2fee4870859341015f6d07298e9c36c1228e378ff04975cd05ea6a
context_sha256: 7bc67b27f70d4f83eb482a9f3b8f44072a74305c62f302e22f25d704f0f018ec
generated_at: 2026-12-14T13:13:27.081383+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/http-readback.ts

## Purpose
Converts the shared HTTP metrics (request counter, error counter, duration histogram from `infrastructure/observability/metrics-http`) into the numbers published by `GET /observability/metrics/overview` and the SSE stream. These are overall request and error totals, plus approximate p50 and p95 latency in milliseconds.

## Key elements
- `sumMetricValues(values)` (exported): sums the `value` fields of a prom-client `get()` result. A metric returns one entry per label combination, so this gives one overall total.
- `percentileFromHistogramBuckets(buckets, totalCount, percentile)` (exported): scans ascending cumulative buckets and returns the first upper bound whose cumulative count reaches `totalCount * percentile`. `percentile` is a fraction in [0, 1]. It returns `0` when there is no data. If the target rank lies beyond the largest finite bucket, it returns the highest finite bound.
- `getHttpRequestCounters()` (exported): reads the request and error counters in parallel with `Promise.all`. Resolves to `{ totalRequests, totalErrors }`.
- `getLatencyPercentiles()` (exported): reads the duration histogram and resolves to `{ p50, p95 }` in ms.
- `aggregateLatencyBuckets` (internal): sums bucket rows across all method/route series, keyed by the `le` boundary.
  - It skips rows whose `metricName` ends in `_sum` or `_count`, and rows with no `le` label.
  - The `+Inf` bucket becomes `totalCount`.
  - It converts boundaries from seconds to milliseconds and sorts them ascending.
- `LatencyBucket` (internal interface): `{ upperBound, cumulativeCount }`. The count is cumulative, not per-bucket.

## Relationships
- Imports `httpRequestsTotal`, `httpRequestErrorsTotal` and `httpRequestDuration` from `src/infrastructure/observability/metrics-http.ts`, and reads them with `get()`.
- `src/modules/observability/controllers/get-observability-metrics-overview.ts` uses `sumMetricValues` to total several counters of its own. The overview endpoint described in the module doc is the consumer of this file's readings.
- `src/modules/observability/services/stream.ts` is a neighbor. The module doc says the SSE stream publishes these same numbers.
- `src/modules/observability/tests/unit/http-readback.test.ts` is the unit test for this file.

## Notes
- Percentiles are bucket boundaries, not interpolated values, so they over-estimate. A true 60ms p95 reports as 100ms. This is deliberately simpler than Prometheus `histogram_quantile`.
- Values cover the whole process lifetime, not a recent window, so a spike is diluted over time. For windowed values, query the scraped histogram with `histogram_quantile` instead.
- Skipping the `_sum` and `_count` rows matters. Including them would inflate the bucket counts.
- A fresh process reports `0` rather than `NaN`.
