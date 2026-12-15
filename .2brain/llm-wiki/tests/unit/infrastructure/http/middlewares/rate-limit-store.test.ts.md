---
source: tests/unit/infrastructure/http/middlewares/rate-limit-store.test.ts
source_sha256: 82786b9c9e5c33c3a0f694a2309c6d2d76f37d94d6bb3196b4b1a9027f1d6015
context_sha256: 82eb48ccae886d1f4cd7bf2d24ec564ca25da429c04120c59010caf4d3a7728e
generated_at: 2026-12-14T16:23:17.298875+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/rate-limit-store.test.ts

## Purpose
Unit tests guarding the rate-limit store against two regressions: (1) issuing several Redis commands before the connection handshake finishes must open exactly one socket (one `connect()`), and (2) two rate-limit budgets keyed on the same account must not be reported as `ERR_ERL_DOUBLE_COUNT`. It exists as a fast check in `npm test` that needs no containers, Redis or multiple processes. The slower `tests/replicas/shared-state.test.ts` proves the full multi-process property but only runs in `complete:manual` and CI.

## Key elements
- `connectCalls`: module-level counter of `connect()` calls across all fake clients in a run.
- `fakeClient()`: Redis client double.
  - `isReady` stays false until a 10 ms handshake resolves.
  - A second `connect()` while one is in flight, or after ready, throws `Socket already opened`, as node-redis does.
  - `sendCommand` answers `'a-fake-sha'` for `SCRIPT` commands and `[1, 60_000]` otherwise, the shapes `rate-limit-redis` requires.
  - `on`, `destroy` and `close` are also stubbed. `destroy` resets the ready/opening state.
- `seam` (`globalThis.rateLimitFakeClient`): how the hoisted `jest.mock('redis')` factory reaches the per-test client, since the factory cannot close over module-scoped variables.
- `describe('the rate limiter’s Redis connection')`: sets `NODE_RATE_LIMIT_REDIS_URL` in `beforeEach` and calls `stopLimitsRedis()` in `afterEach`. Three tests:
  - Two concurrent `increment()` calls produce exactly one `connect()`.
  - Both calls resolve, and the client's `destroy` is not called.
  - With no Redis URL configured, `connect()` is never called (counting falls back to memory).
- `asAccount(id)`: Express middleware that sets `request.authContext` to a stub `AuthContext` with only `id`.
- `describe('two account budgets keyed on the same account…')`: one test.
  - It reloads `@modules/account/rate-limits` via `withReloadedRateLimits` with an unreachable Redis URL (`redis://127.0.0.1:1`).
  - It spies on `logger.error` to collect error codes.
  - It mounts `accountCodeSendLimiter` and `signedInCredentialLimiters[0]` on one Express route.
  - It sends a real `fetch` POST to a listener on port 0 and expects a 200 and no `ERR_ERL_DOUBLE_COUNT`.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit-store.ts`: the subject under test; `rateLimitStore('unit')` supplies `init()` and `increment()`.
- `src/infrastructure/adapters/limits-redis.ts`: provides `stopLimitsRedis()`, used for teardown after each connection test.
- `tests/support/environment.ts`: `setEnvironment` sets or clears `NODE_RATE_LIMIT_REDIS_URL`.
- `tests/support/stub.ts`: `asStub` builds partial stubs for the store options and `AuthContext`.
- `tests/support/rate-limit-harness.ts`: `withReloadedRateLimits` re-imports the rate-limit modules under a given environment.
- `src/types/auth-context.ts` / `src/types/index.ts`: supply the `AuthContext` type imported from `@types`.

## Notes
- The double-count test fails if the store's `prefix` is dropped. `express-rate-limit` tells stores apart by prefix.
- Because the Redis in that test is unreachable, counters fall back to memory, but the same store wrappers run as with a working Redis.
- The "counts in memory" test exists so the single-connect test cannot pass merely by never reaching Redis.
- The original bug mattered because `RedisStore.init()` loads two Lua scripts back to back, so the race hit every process's first request. A failed connection then left the limiter passing requests unbudgeted.
- The test uses a real listener and `fetch` rather than supertest, because a unit test must not boot the app.
- `jest.restoreAllMocks()` runs after each test in the second suite to undo the logger spy.
