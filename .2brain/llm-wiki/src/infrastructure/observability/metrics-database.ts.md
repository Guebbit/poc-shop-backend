---
source: src/infrastructure/observability/metrics-database.ts
source_sha256: 4561f16705dd8ecd8dfbee61e6131ea5488fe9f5d009864d252d3dcfae49343f
context_sha256: baf643ab6bed3d5169fa9244c9af590bd592a4e31c4ae1e7e72817588723b914
generated_at: 2026-12-14T11:09:06.086550+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/metrics-database.ts

## Purpose
Defines the Prometheus metrics for the database layer. It currently holds one counter, for queries that mongod stopped at their `maxTimeMS` limit. Such a timeout is returned as a 503, the same as an outage, so a separate series lets the 5xx alert tell "slow" from "down".

## Key elements
- `queryTimeoutsTotal`: a `prom-client` `Counter` that counts queries stopped by mongod at `maxTimeMS` (error 50). It has no labels, because one number is the signal and the log line carries the operation name. A rate above zero means a query shape is too slow for the limit, or the database is saturated.

## Relationships
- `metric-config.ts`: supplies `counterConfig(...)`, which is spread into the `Counter` options.
- `metrics-registry.ts`: supplies `metricsRegistry`, the only registry the counter is registered on.
- `src/app/error-handling.ts` and `src/infrastructure/http/errors.ts`: the doc comment says the counter is incremented "where the answer is derived", which is where the timeout is mapped to a 503. This file contains no code that references either file.
- `tests/unit/infrastructure/http/errors.test.ts`: no interaction is visible in this file.

## Notes
- This file only defines the counter. Callers increment it.
- The metric's name and help text come from generated metric data through `counterConfig`, not from literals here.
- The module imports `metric-config` through the `@infrastructure/...` alias, but imports `metrics-registry` by relative path.
- Design background is in `docs/understand/observability-layer.md#the-layer-in-one-table`.
