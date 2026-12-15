---
source: src/infrastructure/observability/metrics-rate-limit.ts
source_sha256: 4b0e1895eb795b9bde4b5f2d5915123067cbe171e4f2f70881bd210f0357b2df
context_sha256: 5df7d07d7d139d503361555aab18c535d93725a903fd38fe26542c50850351e8
generated_at: 2026-12-14T11:10:06.555492+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/metrics-rate-limit.ts

## Purpose
Defines the two Prometheus counters for rate limiting. A log line isn't alertable: an outage is logged once, but the number of requests served from the fallback or refused is a count. Both counters register against the shared `metricsRegistry`, like every module's own `metrics.ts`.

## Key elements
- `rateLimitStoreFallbackTotal`: a `Counter` of store operations that could not use the `limits` Redis, labelled by budget namespace. It shows a budget counting in one process only (one budget per app copy, not per deployment). A rate above zero means a limit is weaker than configured.
- `rateLimitRefusalsTotal`: a `Counter` of requests a budget refused with a 429, labelled by budget namespace. It shows a scanner or credential-stuffing run against one budget, including the global brake, which writes no audit entry. A sustained rate is the alert signal.

## Relationships
- `metrics-registry.ts`: supplies `metricsRegistry`, the registry both counters attach to.
- `metric-config.ts`: supplies `counterConfig`, which spreads each metric's definition into the `Counter` options.
- `rate-limit.ts` and `rate-limit-store.ts` (HTTP middlewares): the neighbors tied to rate limiting. The file itself shows only the metric semantics (store fallback and 429 refusals), not the call sites.
- Tests (`rate-limit.test.ts`, `rate-limit-store-selection.test.ts`, `api-key-refusals.test.ts`, `mail-recipient-budget.test.ts`): related through the dependency graph. The file doesn't show what they assert.

## Notes
- The namespace label is bounded by construction: namespaces are literals declared on the budgets, never request data. This keeps label cardinality low.
- Metric names, help text and labels are not defined here. They come from the generated `infrastructureMetricData` (imported from `@infrastructure/observability/metrics.generated`).
- Further background is in `docs/understand/observability-layer.md#the-layer-in-one-table`.
