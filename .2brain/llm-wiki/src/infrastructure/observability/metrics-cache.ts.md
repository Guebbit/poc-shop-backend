---
source: src/infrastructure/observability/metrics-cache.ts
source_sha256: fac0ad7e5aa076dea5c1e158e60b35f7473c28abf41e7a28499e2701a5c179e3
context_sha256: 0ca0e0a4f19e26c52231284657fa12126c3d80a916868f21b0bf791faef6bbfd
generated_at: 2026-12-14T11:08:57.308326+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/metrics-cache.ts

## Purpose
Defines the Prometheus counters for the cache layer and registers them on the shared metrics registry. It exists because a log line can't be alerted on. These counters make silent cache failures and cache behavior observable.

## Key elements
- `cacheInvalidationFailuresTotal`: a `Counter` for cache invalidations that could not reach Redis, labelled by tag. It flags the case where a write succeeds but its cached predecessor is not removed, so a stale response is served for the endpoint's full TTL. The response has already gone out by the time this is known, so a metric is the only possible reaction. A rate above zero means the catalogue is serving stale data.
- `cacheRequestsTotal`: a `Counter` of `setCache` lookups by outcome. It is the only hit/miss signal the cache has. The outcomes are:
  - `hit`: fresh.
  - `stale`: past soft expiry, served from the old body.
  - `refresh`: past soft expiry, and this caller won the rebuild claim.
  - `miss`: nothing cached.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: supplies `metricsRegistry`, which both counters register against.
- `src/infrastructure/observability/metric-config.ts`: supplies `counterConfig(...)`, which builds each counter's options from the generated metric data.
- `src/infrastructure/adapters/cache.ts` and `src/infrastructure/http/middlewares/cache.ts`: the cache adapter and middleware sit next to this file in the graph. The doc comments tie the counters to invalidation failures and to `setCache` branches. This file itself imports neither of them.
- `tests/unit/infrastructure/adapters/cache.test.ts` and `tests/unit/infrastructure/http/middlewares/cache.test.ts`: related through the graph. Nothing in this file shows how they use the counters.

## Notes
- Label cardinality is bounded by construction. Invalidation tags are literals declared on routes, never request data. Request outcomes are the four literals produced by `setCache`'s branches.
- The counter names, help text and label names are not in this file. They come from the generated metric data (`infrastructureMetricData`, imported from `@infrastructure/observability/metrics.generated`).
