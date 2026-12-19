---
source: src/infrastructure/adapters/redis.ts
source_sha256: 15e629727814eb1aabbe23578be95f216c6207dbfa125e3203b4468a2af375ff
context_sha256: 95daf5144e555fcab8447397308ab0d6057e079f67a37e4247a7fc682e95c33a
generated_at: 2026-12-19T10:57:45.251096+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/redis.ts

## Purpose
Holds what every Redis-backed adapter shares: building the Redis URL from environment config, the node-redis client options, graceful shutdown of a client, and classifying "server unreachable" errors. Per-adapter concerns are deliberately left out: the `error` listener, and the retry behaviour around `connect()`.

## Key elements
- `configuredRedisUrl()`: returns `NODE_REDIS_URL` if set. Otherwise it assembles `redis://[:password@]host:port` from `NODE_REDIS_HOST`, `NODE_REDIS_PORT` and `NODE_REDIS_PASSWORD`, with the password URL-encoded. It returns `undefined` when neither is configured (no `NODE_REDIS_URL`, and no port). Callers treat that as "unconfigured", not as an error.
- `createRedisClient(url)`: builds a node-redis client from the shared options. The options (`redisClientOptions`, private) are:
  - 1s connect timeout.
  - `reconnectStrategy: false`, so there is no background reconnect loop.
  - 1s command timeout (`commandOptions.timeout`), which covers only commands still waiting to be written.
  - 1s `socketTimeout`, an idle timer that guards against half-open connections.
  - A `PING` every 500ms (`pingInterval`), which keeps healthy idle sockets from hitting the idle timeout.
  - `RESP: 2` and `maintNotifications: 'disabled'`, set explicitly instead of inheriting node-redis 6 defaults.
- `RedisClient`: the type `ReturnType<typeof createRedisClient>`. It is derived because node-redis 6's own `RedisClientType` defaults to RESP3.
- `closeRedisClient(client | undefined)`: does nothing for `undefined`. Otherwise it calls `close()`, which waits for queued replies, and falls back to `destroy()` if that fails.
- `isRedisConnectionError(error)`: returns true if the error is an `instanceof` one of `ClientClosedError`, `ClientOfflineError`, `ConnectionTimeoutError`, `SocketClosedUnexpectedlyError` or `SocketTimeoutError`.

## Relationships
- Imports `redisConfig` from `config.ts` to read the `NODE_REDIS_*` variables.
- The module docblock names two adapter patterns that build on this file: a cache that creates a fresh client per connect attempt, and a rate limiter that keeps one client across attempts. These correspond to the neighbors `cache.ts` and the rate-limit files (`limits-redis.ts`, `rate-limit-store.ts`). The visible content does not show how each one uses the helpers.
- The `RedisClient` comment mentions `rate-limit-redis` raw commands, which depend on the RESP2 wire format.
- A doc comment points to `src/infrastructure/http/errors.ts#databaseErrorInterpreter`: a Redis outage deserves the same status as a Mongo outage.
- The tests `tests/unit/infrastructure/adapters/redis.test.ts` and `tests/replicas/redis-idle.test.ts` are neighbors. The idle test presumably covers the ping/idle-timeout behaviour.

## Notes
- `socketTimeout` is an idle timer, so removing `pingInterval` would close healthy connections after about 1s of quiet. The comments say this made `cacheState()` read `unavailable` between requests.
- `commandOptions.timeout` does not cover a reply that never arrives once the command is on the wire. `socketTimeout` is the only guard there.
- node-redis error classes do not set `.name`, so detection uses `instanceof`, unlike `mongo-errors.ts`, which matches on name.
- `reconnectStrategy` must be the literal `false` (`as const`) to satisfy the node-redis types.
