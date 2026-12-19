---
source: src/infrastructure/adapters/redis.ts
source_sha256: 15e629727814eb1aabbe23578be95f216c6207dbfa125e3203b4468a2af375ff
<<<<<<< HEAD
context_sha256: 95daf5144e555fcab8447397308ab0d6057e079f67a37e4247a7fc682e95c33a
generated_at: 2026-12-14T10:52:09.501806+00:00
=======
context_sha256: 4860078caba21104711a91055583347c029e8ea61cc5e5eb94c1643f113de90e
generated_at: 2026-12-19T06:12:36.839631+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/redis.ts

## Purpose
<<<<<<< HEAD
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
=======
Holds what every Redis-backed adapter shares: how the Redis URL is built from environment config, the node-redis client options, how a client is closed on shutdown, and how to recognise a "server unreachable" error. It deliberately leaves out the `error` listener and the retry behaviour around `connect()`, because each adapter differs there.

## Key elements
- `configuredRedisUrl()` returns `NODE_REDIS_URL` if set. Otherwise it builds `redis://[:password@]host:port` from `NODE_REDIS_HOST`, `NODE_REDIS_PORT` and `NODE_REDIS_PASSWORD`, with the password URL-encoded. It returns `undefined` when there is no URL and no port, which callers treat as "unconfigured" rather than an error.
- `createRedisClient(url)` builds a node-redis client from the shared options.
- `RedisClient` is the type of that client, derived with `ReturnType`. It is derived because node-redis 6's own `RedisClientType` defaults to RESP3, and this client uses RESP2.
- `closeRedisClient(client | undefined)` calls `close()` and falls back to `destroy()` if that fails. It does nothing when the client is `undefined`.
- `isRedisConnectionError(error)` is true if the error is an `instanceof` any of `ClientClosedError`, `ClientOfflineError`, `ConnectionTimeoutError`, `SocketClosedUnexpectedlyError` or `SocketTimeoutError`.
- `redisClientOptions` is private. It sets:
  - `connectTimeout` to 1000 ms.
  - `reconnectStrategy: false`, so there is no background reconnect loop.
  - `commandOptions.timeout` and `socketTimeout`, both 1000 ms.
  - `pingInterval` of 500 ms.
  - `RESP: 2`.
  - `maintNotifications: 'disabled'`.

## Relationships
- `config.ts`: `configuredRedisUrl` reads `redisConfig()` from it.
- `cache.ts` and `limits-redis.ts`: the file's header comment describes the cache and rate limiter as the adapters that share this module. Each adapter supplies its own `error` listener and its own `connect()` retry handling.
- `src/infrastructure/http/errors.ts`: `isRedisConnectionError` is meant to give a Redis outage the same status as a Mongo one, per `databaseErrorInterpreter`.
- `src/infrastructure/http/middlewares/rate-limit-store.ts`: the doc comments mention `rate-limit-redis`'s raw commands, which were written against RESP2. That is why the protocol is pinned.
- `tests/unit/infrastructure/adapters/redis.test.ts` and `tests/replicas/redis-idle.test.ts`: the file's tests. The replica test is probably about idle-connection behaviour, but its contents aren't shown.

## Notes
- `commandOptions.timeout` only covers a command waiting to be written. A half-open connection that never replies is caught by `socketTimeout`.
- `socketTimeout` is an idle timer. `pingInterval` (500 ms) keeps healthy connections alive. Without it the socket closed after every quiet second, and `cacheState()` read `unavailable` between requests.
- Redis errors are matched with `instanceof` rather than `.name`, because node-redis error classes don't set `.name`. This differs from how `mongo-errors.ts` matches Mongo errors.
- `reconnectStrategy` must be the literal `false`, not `boolean`, to type-check against node-redis' socket options.
- RESP2 and disabled maintenance notifications are set explicitly, so a node-redis 6 default change doesn't alter the wire format.
>>>>>>> core
