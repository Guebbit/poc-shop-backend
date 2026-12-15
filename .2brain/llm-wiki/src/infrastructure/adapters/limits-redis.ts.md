---
source: src/infrastructure/adapters/limits-redis.ts
source_sha256: d2c6500517b87030d7e87cb3903ac7f63a289ed5a6ebc826989a53cbc976d4e5
context_sha256: 62d649441ad18dba0b35cd6cbf5359052995f7210aecd6803e90bc5e7b5d4fe7
generated_at: 2026-12-14T10:49:43.194269+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/limits-redis.ts

## Purpose
Manages the connection to the `limits` Redis, a separate `noeviction` instance that holds rate-limit counters and single-use claims (e.g. spent ALTCHA solutions). It is kept apart from the `allkeys-lru` response-cache Redis so cache pressure can never evict a counter (a budget reset) or a claim (a replayable solution). There is no fallback to the cache's URL: if `NODE_RATE_LIMIT_REDIS_URL` is unset, callers use in-process stores.

## Key elements
- `limitsKeyPrefix()`: returns `NODE_RATE_LIMIT_REDIS_PREFIX` from `rateLimitConfig()`. It is separate from the cache prefix, so rotating or flushing the cache doesn't affect limits.
- `limitsRedisUrl()`: returns `NODE_RATE_LIMIT_REDIS_URL`, or `undefined` when unset. It never falls back to the cache URL.
- `buildLimitsClient(url)`: creates a client via `createRedisClient` without connecting it. It attaches a no-op `'error'` listener, because an unhandled node-redis `'error'` event would crash the process.
- `sendToLimits(url, command)`: sends a raw command, opening the shared connection on first use. It resolves a `RedisReply`. On failure it destroys the client, forgets the connection, reports unavailability, and rethrows.
- `stopLimitsRedis()`: closes the connection on shutdown. It is a no-op if none was opened.
- `claimLimitsKey(key, seconds)`: runs `SET NX EX` under `<prefix>:claim:<key>`. It resolves `'claimed'` for the single winner, `'taken'` for later callers, and `'unavailable'` if there is no URL or the command fails (it logs a warning).
- `isLimitsKeyClaimed(key)`: runs a read-only `EXISTS`. It returns `true` only if Redis confirms the claim. It returns `false` on a miss, no URL, or any failure.
- Internal `connectionFor(url)` builds a single memoised `ManagedConnection<RedisClient>` via `manageConnection`. `claimKey` namespaces claim keys.

## Relationships
- Uses `src/infrastructure/adapters/redis.ts` (`createRedisClient`, `closeRedisClient`, `RedisClient`) for client construction and teardown.
- Uses `src/infrastructure/adapters/managed-connection.ts` (`manageConnection`) for the memoised handle, deduped connect, and warn-once unavailability reporting.
- Reads its URL and prefix from `src/infrastructure/http/config.ts` (`rateLimitConfig`).
- Logs through `src/infrastructure/adapters/logger.ts`: an error when Redis is unreachable, an info when it recovers, and warnings on failed claim commands.
- Presumably consumed by `src/infrastructure/http/middlewares/rate-limit-store.ts` (Redis-backed rate-limit store, via `sendToLimits`) and `src/infrastructure/adapters/antibot-providers/altcha-store.ts` (single-use claims). Neither file's contents are shown here.
- `src/infrastructure/runtime/server-lifecycle.ts` is a graph neighbor, likely the caller of `stopLimitsRedis` on shutdown.
- The unit tests `tests/unit/infrastructure/adapters/limits-redis.test.ts`, `tests/unit/infrastructure/http/middlewares/rate-limit-store.test.ts` and `tests/unit/infrastructure/http/middlewares/rate-limit-store-selection.test.ts` cover this module and its consumers. `scenarios/support/demo.ts` and `scenarios/support/scripted-environment.ts` are also linked neighbors.

## Notes
- Unlike the cache adapter, `getOrThrow` rejects rather than resolving `undefined`, so each caller picks its own safe fallback. The claim helpers fall back to `'unavailable'` or `false`, so callers keep their in-process floor.
- The connection keeps its own `redisClient` across connect attempts instead of creating a fresh client each time. node-redis rejects a second `connect()` racing the first with `Socket already opened`. The client is dropped and destroyed only when `connect()` fails, or on `forget()` or `close`.
- `isEnabled` is hardcoded to `true`. The decision to use Redis is made by whoever builds a Redis-backed store.
- While Redis is down, budgets count per process and claims are per process. The unavailable message is logged at `error` level.
- `// Stryker disable` comments exclude the logger calls from mutation testing.
