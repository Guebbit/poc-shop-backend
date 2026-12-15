---
source: tests/replicas/support/redis.ts
source_sha256: 79efc8bfacb53bd3be3ea07bb278bbc3088d51af79fbba5526f5d7b8252be55b
context_sha256: 67ff2c1339a2642812343c288defc53ce3a7e5ec31080e641dc339af2de8b578
generated_at: 2026-12-14T15:55:53.810971+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/redis.ts

## Purpose
Provides a real Redis for the replicas test suite to count against. It uses `NODE_TEST_REDIS_URL` if set (as CI does, with a service container already listening). Otherwise it starts a throwaway container through the repo's existing container engine instead of testcontainers, which avoids a new dependency.

## Key elements
- `startRedis()`: the only function the file exports besides the type. It returns `Promise<TestRedis>`.
  - If `NODE_TEST_REDIS_URL` is set and non-blank after trimming, it returns that URL with a no-op `stop`.
  - Otherwise, if no container engine is on PATH, it rejects with an error. The message suggests setting `NODE_TEST_REDIS_URL` or making an engine available through `CONTAINER_ENGINE` (default podman).
  - Otherwise it calls `startContainer` with the image, the name prefix `node-backend-replicas-redis`, and port 6379. It then waits for `PING` to return `+PONG` and resolves with `redis://127.0.0.1:<hostPort>` and the container's `stop`.
- `TestRedis` (interface): `{ url, stop }`.
- `image()` (internal): uses `NODE_TEST_REDIS_IMAGE` if set, otherwise reads the `cache` service image from `compose.yaml` via `composeImage`, so tests run on the same Redis as dev and production.
- `waitForPong(port, timeoutMs)` (internal): opens a raw `net` socket to 127.0.0.1, sends `PING\r\n`, and retries every 250 ms through `retryUntil`. A reply that is not `+PONG` rejects. On timeout it throws "Redis never answered on <port>". `startRedis` calls it with a 60 s timeout.

## Relationships
- `tests/support/container-engine.ts`: supplies `containerEngine`, `containerEngineAvailable` and `startContainer`. According to the file's comments, `startContainer` reaps containers left by killed runs once their owner process is gone.
- `tests/support/compose-image.ts`: supplies `composeImage`, which resolves the Redis image for `image()`.
- `tests/support/eventually.ts`: `retryUntil` drives the PING polling.
- `tests/replicas/notification-fanout.test.ts`, `redis-idle.test.ts` and `shared-state.test.ts`: neighbors in the dependency graph, presumably the suite's consumers of `startRedis`. The file's content does not show them.
- `src/infrastructure/adapters/logger.ts`: this file does not import or call it, so no interaction is visible here.

## Notes
- The `@tests/...` import aliases map to `tests/support/`.
- Inside a container, a test cannot start its own container, so `NODE_TEST_REDIS_URL` is the only option there.
- The container name is per run.
- A provided `NODE_TEST_REDIS_URL` is never stopped or cleaned up by this helper.
- The readiness check is a raw socket `PING` with no Redis client and no auth. A Redis that requires auth would reject with a non-`+PONG` reply.
