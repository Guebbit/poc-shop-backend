---
source: tests/replicas/redis-idle.test.ts
source_sha256: 0bc98133c01f9a047af1ac0a49ae7c7e9da6acb22f3ebd0ddad69e320ed33548
context_sha256: c5e2b119ee0d749328bafae9574cf8d00faea5704134d44d89ccfa6e70e3529d
generated_at: 2026-12-14T15:53:50.651579+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/redis-idle.test.ts

## Purpose
An integration test that runs the shared Redis client against a real Redis, leaves it idle past its socket ceiling, and checks it is still usable. It guards against a regression where `socketTimeout` (node-redis' idle timer) closed a healthy client after one quiet second without a keepalive ping, which made cache reads report `unavailable` between requests.

## Key elements
- `IDLE_MS` (2500): the idle wait, set longer than the 1s idle ceiling so a client with no keepalive would already have closed.
- `describe('the shared Redis client, idle')`: the test suite.
- `beforeAll`: calls `startRedis()` to get a test Redis, builds a client with `createRedisClient(started.url)`, attaches a no-op `error` handler, then connects.
- `afterAll`: calls `closeRedisClient(client)`, then `redis.stop()`.
- The single test, `stays ready past its idle ceiling and still answers`: waits `IDLE_MS`, asserts `client.isReady` is `true`, then asserts `client.ping()` returns `'PONG'`.

## Relationships
- `src/infrastructure/adapters/redis.ts`: supplies `createRedisClient`, `closeRedisClient` and the `RedisClient` type. This is the client under test, which the file's header describes as the one every Redis adapter builds.
- `tests/replicas/support/redis.ts`: supplies `startRedis` and the `TestRedis` type, which provide a real Redis instance (with a `url` and a `stop()` method) for the test.

## Notes
- The test depends on real time: it sleeps 2.5s, so it is slow by design and tied to the 1s idle ceiling configured in the adapter. If that ceiling changes, `IDLE_MS` must still exceed it.
- The no-op `error` listener keeps client errors from becoming unhandled. A failure shows up in the `isReady` and `ping` assertions rather than as a thrown error event.
- `describe`, `it`, `expect`, `beforeAll` and `afterAll` are used as globals, not imported.
