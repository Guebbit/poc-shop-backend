---
source: tests/replicas/notification-fanout.test.ts
source_sha256: a2d5eaa3061a94d22b83541e78463848ee1643d159bf2e024fab5dea3f9c37c0
context_sha256: a3ec425ad0f22f7a640ec1ab579f86ddbe0f1d30c4b0a76936a4b2757305efc6
generated_at: 2026-12-14T15:53:45.122977+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/notification-fanout.test.ts

## Purpose
Integration test (requires the `notifications` module) that checks live notification streams work across processes. A stream is held by one app copy, while the write it must report happens elsewhere: on another copy, or in a plain "cron-like" process with no streams. Only the shared Redis can carry the frame between them, so each case receives a frame the writer's own process could not have delivered.

## Key elements
- `COPIES` (2) and `jest.setTimeout(COPIES * BOOT_TIMEOUT_MS + 120_000)`: copies boot sequentially, and the extra margin allows for a Redis pull.
- `FRAME_TIMEOUT_MS` (5000): the failure budget for a frame to arrive, not the expected latency.
- `writeFromAnotherProcess(env, userId)`: runs `tests/replicas/support/write-notification.ts` through `runSupportProcess` with the copies' environment, and resolves once it exits 0.
- `readAllUntilHeard(viaCopy, bearer, stream)`: repeatedly POSTs `/notifications/read-all` through one copy (expecting 204) until the stream held by a different copy receives `notifications.read`. It uses `retryUntil` with a 30 s window (`SUBSCRIBE_WINDOW_MS`), a 50 ms retry interval, and a 500 ms wait per attempt (`ATTEMPT_WAIT_MS`).
- `beforeAll` / `afterAll`: start and stop a Redis via `startRedis`. `beforeAll` throws if neither a container engine nor `NODE_TEST_REDIS_URL` is available, deliberately refusing to skip.
- Test 1: a frame written via copy B (`replicas.direct(1)`) reaches a stream on copy A (`direct(0)`).
- Test 2: after the subscriber is confirmed live, a separate plain process writes a notification for the account's `id`. The test then expects a `notifications.created` frame containing `from-the-cron-process`.

## Relationships
- `tests/replicas/support/redis.ts`: `startRedis` / `TestRedis` provide the Redis, whose URL is passed to the copies as `NODE_REDIS_URL`.
- `tests/replicas/support/copies.ts`: `withReplicas` boots the copies behind a proxy and exposes `direct(n)` and `environment`; `BOOT_TIMEOUT_MS` sets the timeout.
- `tests/replicas/support/client.ts`: `signUpAndLogIn`, `call` and `jsonHeaders` provide the HTTP helpers and auth (bearer token and cookie).
- `tests/replicas/support/event-stream.ts`: `openEventStream` / `HeldStream` hold the SSE stream and provide `waitForEvent`, `received` and `close`.
- `tests/replicas/support/run-process.ts`: `runSupportProcess` runs the writer script.
- `tests/support/container-engine.ts`: `containerEngineAvailable` is used in the Redis precondition check.
- `tests/support/eventually.ts`: `retryUntil` drives the retry loop.

## Notes
- The subscriber opens together with the stream, and Redis keeps no message for a subscriber that isn't there yet. The first write can therefore be lost, which is why the test retries `read-all` until a frame arrives.
- In the cron case, the subscriber is confirmed live before the writer runs, because the writer's single frame is not retried.
- Streams are always closed in `finally` blocks.
- Setup (sign-up and login) goes through the proxy, while the stream and the write use direct per-copy URLs.
