---
source: src/infrastructure/adapters/cache.ts
source_sha256: 0aec56a87750abac74ab2efbbbd69cb0852913263304f35819ca5ed2049a34d0
context_sha256: 0574e39e07734ea91e1cb09433a04cfac9509ecb5897cd9486f895c613b40e8e
generated_at: 2026-12-14T10:46:58.213479+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/cache.ts

## Purpose
Redis cache adapter that acts as an opaque byte store with tag-based grouping. Every function fails open: if Redis is unreachable or caching is disabled, the app keeps serving without a cache instead of erroring. What is cached (currently HTTP responses) and how it is serialized is left to callers.

## Key elements
- `cacheState()` returns a `DependencyStatus` for `GET /observability/health`. It reads memoised connection state and does no I/O.
- `startCache()` warms the connection at boot so the first request doesn't pay the connect cost. It is not meant to block server startup.
- `stopCache()` closes Redis gracefully and forgets the client.
- `getCacheValue(key)` reads one value. It resolves `undefined` on a miss, a Redis failure, or when caching is disabled.
- `getCacheValues(keys)` reads many values with one `MGET`. It returns one slot per key, in order, with `undefined` for misses and failures.
- `deleteCacheValues(keys)` deletes keys with one `DEL`. It never rejects. A failed delete is logged, and the entry's TTL bounds how long it can stay stale.
- `setCacheValue(key, value, ttlSeconds, tags = [])` writes a value with `EX` TTL and indexes it under each tag. It never rejects. A `ttlSeconds <= 0` is a no-op. Empty and duplicate tags are dropped.
- `indexUnderTag` (internal) adds the key to a tag's sorted set, scored by the entry's expiry in epoch ms. It first prunes members whose score has passed. It then keeps the set alive at least as long as its newest member using two expiry calls (`NX`, then `GT`).
- `cacheConnection` (internal) is a `manageConnection<RedisClient>` instance. It is the single shared connection per process.
- `isCacheEnabled` (internal) is true only when a Redis URL is configured **and** `NODE_REDIS_CACHE_ENABLED` is truthy.
- `prefix` (internal) builds namespaced keys using `NODE_REDIS_CACHE_PREFIX`.

## Relationships
- **`managed-connection.ts`**: supplies `manageConnection` and `DependencyStatus`. Connection lifecycle (memoise, share in-flight connect, warn once) lives there. This file supplies only the Redis-specific `isEnabled`, `isReady`, `connect` and `close`.
- **`redis.ts`**: supplies `createRedisClient`, `closeRedisClient`, `configuredRedisUrl` and the `RedisClient` type.
- **`config.ts`**: `redisConfig()` provides `NODE_REDIS_CACHE_ENABLED` and `NODE_REDIS_CACHE_PREFIX`.
- **`logger.ts`**: used to warn on failed reads, writes and deletes.
- **`@infrastructure/observability/metrics-cache`**: imports `cacheInvalidationFailuresTotal`. The visible part of the file does not use it.
- The remaining neighbors (`src/infrastructure/http/middlewares/cache.ts`, `src/app/process-boot.ts`, `scripts/db/cache-clear.ts` and others) are in the dependency graph. The visible part of this file doesn't show how they use it.

## Notes
- The `error` listener on the client is mandatory. An unhandled `'error'` event from the node-redis EventEmitter would crash the process.
- Each connect attempt builds a new client. A client that never finished connecting is not reused.
- `isReady` is used rather than `isOpen`, so a client that has dropped is replaced instead of being returned dead.
- Staging and production must use different `NODE_REDIS_CACHE_PREFIX` values, or they will read each other's cached entries.
- `NODE_REDIS_CACHE_ENABLED=0` is a kill switch for debugging a stale cache without tearing down Redis.
- Tag indexes are sorted sets rather than plain sets, so members expire along with their entries instead of accumulating.
- The `GT` mode of `EXPIRE` requires Redis 7+.
- `setCacheValue` uses the flat `EX` option, with an eslint-disable for the deprecated shape.
- `getCacheValues` reads duplicate keys twice.
