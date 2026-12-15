---
source: src/modules/observability/tests/unit/http-readback.test.ts
source_sha256: 21d7cb8d78d9d42a33757011b661484255f2e90fbeaabc4d5fe5320a4554efe2
context_sha256: 7de36944a161fd585aa2557e820fbdbe35bb6ad28baeeafbd35e3d2344d52f54
generated_at: 2026-12-14T13:16:07.409212+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/tests/unit/http-readback.test.ts

## Purpose
Unit tests for the HTTP metrics readback helpers in `src/modules/observability/http-readback.ts`. They cover the pure histogram percentile calculation and the end-to-end latency percentile readback of metrics recorded through the HTTP metrics infrastructure.

## Key elements
- **`percentileFromHistogramBuckets` tests**
  - An empty bucket list with a total of 0 returns `0`.
  - With buckets `{upperBound, cumulativeCount}` of (10, 2), (25, 5) and (50, 9) and a total of 10, the function returns the `upperBound` of the first bucket whose cumulative count reaches the percentile threshold. p50 gives `25` and p95 gives `50`.
- **`getLatencyPercentiles` test**
  - It records one request with `recordRequestMetric` (`GET /latency`, status 200, `durationMs: 40`) and reads back `p95`.
  - It expects `p95` to be `50`. The histogram stores seconds, and 40 ms falls in the 0.05 s bucket, so the readback reports that bucket boundary as 50 ms.

## Relationships
- Imports `getLatencyPercentiles` and `percentileFromHistogramBuckets` from `src/modules/observability/http-readback.ts`, which is the code under test.
- Imports `recordRequestMetric` from `src/infrastructure/observability/metrics-http.ts` (via the `@infrastructure` alias). It uses this to populate the metrics that `getLatencyPercentiles` reads.

## Notes
- The latency test checks the seconds-to-milliseconds unit conversion. The result is a bucket upper bound (50), not the recorded value (40).
- The latency test does not reset metrics or use a fresh registry. It relies on the shared metric state, so other recordings in the same process could affect the result.
