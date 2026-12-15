---
source: src/infrastructure/http/middlewares/rate-limit-store.ts
source_sha256: 660a89326d26b25ef91a73ef1587d6e8431d37e446e8565a3b1b42f907b6b2ee
context_sha256: 6dacbbc0e025226763a4148bab0910af3331097b759cd9f030274a83e76e0084
generated_at: 2026-12-14T11:03:23.548618+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/rate-limit-store.ts

## Purpose
Builds the counter stores used by the rate limiters. `express-rate-limit`'s default in-process `Map` gives each process its own budget, so the effective limit becomes `budget × processes`. When a `limits` Redis URL is configured, this file backs counters with that Redis (a separate instance from the response cache, so cache floods cannot evict counters), making one shared budget. If Redis fails, counters fall back to per-process memory so limits still hold (fail secure). Nothing refuses to boot without the limits Redis; configuring it is the operator's job.

## Key elements
- `SyncInitStore` (type): a `Store` whose `init` is typed synchronous, to avoid floating-promise noise at call sites.
- `breaker` / `BREAKER_WINDOW_MS` (30 s): one process-wide breaker (from `createBreaker`) shared by all budgets; after a Redis error every budget skips Redis until the window passes and one request probes it again.
- `lazyRedisStore(namespace, url)`: wraps `rate-limit-redis`'s `RedisStore`, constructing it only on the first operation so importing the module opens no connection. It uses the key prefix `<limitsKeyPrefix>:<namespace>:` and sends commands through `sendToLimits`. It replays the `init` options (`windowMs`) when it builds the store, and on init failure it logs the error and drops the failed store so the next request builds a fresh one.
- `failoverStore(namespace, primary)`: routes each operation to Redis while the breaker admits it. On failure it opens the breaker, logs one warning per outage and serves the call from a `MemoryStore`. Each fallback increments `rateLimitStoreFallbackTotal{namespace}`, which is initialised to 0 at startup.
- `memoryStores` and `resetMemoryRateLimitCounters()` (exported): track every in-process `MemoryStore` and reset them all. This is for the demo's `POST /__test/restore` (demo profile only), so a spent budget does not survive a reseed. Redis stores are not tracked here; `clearRateLimitCounters` owns those.
- `plainStore(namespace)`: returns a `MemoryStore` (registered in `memoryStores`) when no limits URL is set. Otherwise it returns `failoverStore(lazyRedisStore(...))`.
- `liveHits(record)`: the hit count, or 0 once `resetTime` has passed. This stops `MemoryStore#get` from keeping a lockout alive past its window.
- `Escalation` (interface, exported): `{ limit, doublings }`.
- `escalatingStore(namespace, escalation)`: a store whose lockout doubles each time a key hits the cap again. It uses one plain store per level (window `windowMs × 2^level`, namespaced `:x<level>`) plus a `:strikes` store whose window outlasts the longest lockout. `lockedLevel` checks levels from highest to lowest. `levelOf` returns the locked level, or else the level chosen by the strike count (capped at `doublings`). It is recomputed from the counters each time, so there is no per-key memory to grow.

The rest of the file is not shown here, so this page does not cover any further exports, such as the store selection or `clearRateLimitCounters`.

## Relationships
- `src/infrastructure/adapters/limits-redis.ts`: supplies `limitsRedisUrl`, `limitsKeyPrefix`, `buildLimitsClient` (imported) and `sendToLimits`, which carries every Redis command.
- `src/infrastructure/adapters/redis.ts`: `closeRedisClient` is imported.
- `src/infrastructure/adapters/cache.ts`: `drainMatchingKeys` is imported.
- `src/infrastructure/adapters/logger.ts`: logs store init failures and the outage warning.
- `src/infrastructure/http/middlewares/store-breaker.ts`: `createBreaker` provides the shared breaker (`admit`, `succeeded`, `failed`).
- `src/infrastructure/observability/metrics-rate-limit.ts`: `rateLimitStoreFallbackTotal` counts fallbacks per namespace.
- `src/infrastructure/http/middlewares/rate-limit.ts`: the limiter middleware, the likely consumer of these stores.
- `scenarios/apply.ts`, `scenarios/support/demo.ts`, and the demo-routes integration test: tie into the demo restore flow that resets counters.
- The unit tests (`rate-limit-escalation`, `rate-limit-store-clear`, `rate-limit-store-selection`, `rate-limit-store`) cover escalation, clearing, store selection and the store itself.

## Notes
- The `.catch()` on the lazy store's `init` is required. Without it, an init failure becomes an unhandled rejection, and `RedisStore` would keep awaiting the rejected script-load promise, leaving the limiter open until a restart.
- `decrement` and `resetKey` on the failover store resolve to `undefined` whichever backend served them.
- With no `limits` Redis URL the counters are plain per-process memory, with no failover.
