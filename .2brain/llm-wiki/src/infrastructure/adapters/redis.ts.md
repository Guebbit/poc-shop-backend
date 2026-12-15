---
source: src/infrastructure/adapters/redis.ts
source_sha256: 15e629727814eb1aabbe23578be95f216c6207dbfa125e3203b4468a2af375ff
context_sha256: 95daf5144e555fcab8447397308ab0d6057e079f67a37e4247a7fc682e95c33a
generated_at: 2026-12-14T10:52:09.501806+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/redis.ts

## Purpose
Holds what every Redis-backed adapter shares: building the Redis URL from environment config, the node-redis client options, closing a client on shutdown, and classifying "server unreachable" errors. Behaviour that differs per adapter is deliberately left out: the `error` listener, and retry logic around `connect()`.

## Key elements
- `configuredRedisUrl()`: returns `NODE_REDIS_URL` if set. Otherwise it builds `redis://[:password@]host:port` from `NODE_REDIS_HOST`, `NODE_REDIS_PORT` and `NODE_REDIS_PASSWORD`, URL-encoding the password. It returns `undefined` when neither a URL nor a port is configured, meaning Redis is unconfigured rather than an error.
- `createRedisClient(url)`: wraps node-redis `createClient` with the shared options.
- `RedisClient`: type derived as `ReturnType<typeof createRedisClient>`. This is used because node-redis 6's own `RedisClientType` defaults to RESP3.
- `closeRedisClient(client | undefined)`: no-op for `undefined`. Otherwise it calls `close()` (graceful) and falls back to `destroy()` if that fails.
- `isRedisConnectionError(error)`: `instanceof` check against `ClientClosedError`, `ClientOfflineError`, `ConnectionTimeoutError`, `SocketClosedUnexpectedlyError` and `SocketTimeoutError`.
- `redisClientOptions` (private): the options object, described below.

### Client options
- `connectTimeout` is 1000 ms.
- `reconnectStrategy: false` turns off background reconnecting; each adapter drives its own recovery.
- `commandOptions.timeout` is 1000 ms. It only covers commands still waiting to be written.
- `socketTimeout` is 1000 ms. It is an idle timer that closes the socket, which guards against half-open connections.
- `pingInterval` is 500 ms. It keeps healthy idle connections from tripping `socketTimeout`.
- `RESP: 2` and `maintNotifications: 'disabled'` are set explicitly rather than inherited from node-redis 6 defaults.

## Relationships
- Imports `redisConfig` from `config.ts` to read the `NODE_REDIS_*` settings.
- Its docs name the cache and the rate limiter as the adapters that build clients through it. Those are likely `cache.ts`, `limits-redis.ts` and `rate-limit-store.ts`, but the file itself does not name them.
- Its comments reference `cacheState()` and `rate-limit-redis`'s raw commands as depending on the RESP2 wire format.
- Tests: `tests/unit/infrastructure/adapters/redis.test.ts` and `tests/replicas/redis-idle.test.ts`. The latter presumably covers the idle/keepalive behaviour.

## Notes
- The 1 s `socketTimeout` is an idle timer, so it closes healthy connections too unless `pingInterval` keeps them talking. Without the ping, the socket closed every quiet second and `cacheState()` read `unavailable` between requests.
- `commandOptions.timeout` does not cover a reply that never arrives once the command is on the wire. `socketTimeout` is the guard for that case.
- node-redis error classes don't set `.name`, so matching must use `instanceof`. This differs from `mongo-errors.ts`, which matches by name.
- `isRedisConnectionError` is meant to deserve the same status as a Mongo outage, per the `databaseErrorInterpreter` reference in its docs.
- `reconnectStrategy` must be the literal `false`, not `boolean`, to satisfy node-redis' types.
