---
source: tests/unit/infrastructure/adapters/redis.test.ts
source_sha256: 129f631f1f17fe07300fd120ba94c5d7534656a5d7b400f922558941afbe6fcc
context_sha256: 53be4b2bcc1b3327e9b0bb98b5c11d706122d7cc7ce0e88dbc6a8f111134c840
generated_at: 2026-12-14T16:17:41.276703+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/redis.test.ts

## Purpose
Unit tests for the two pure helpers in `src/infrastructure/adapters/redis.ts`: `isRedisConnectionError` and `configuredRedisUrl`. The rest of the Redis module (client construction, close) is not covered here. It is exercised through the cache and rate-limit adapters that open a real socket.

## Key elements
- **`describe('isRedisConnectionError')`**
  - Uses `it.each` with real node-redis error instances: `ClientClosedError`, `ClientOfflineError`, `ConnectionTimeoutError`, `SocketClosedUnexpectedlyError` and `SocketTimeoutError(1000)`. Each must return `true`.
  - Checks that an ordinary `Error` (a `WRONGTYPE ...` message) and `undefined` return `false`.
- **`describe('configuredRedisUrl')`**
  - With host, port and password set, the URL is built as `redis://:<encoded-password>@host:port`. The password `p@ss/w#d` becomes `p%40ss%2Fw%23d`.
  - With no password, the URL has no credentials: `redis://cache:6379`.

## Relationships
- Imports `isRedisConnectionError` and `configuredRedisUrl` from `@infrastructure/adapters/redis` (`src/infrastructure/adapters/redis.ts`), the module under test.
- Imports `setEnvironment` from `@tests/environment` (`tests/support/environment.ts`) to set the `NODE_REDIS_*` variables for each `configuredRedisUrl` case.
- Imports the error classes directly from the `redis` package.

## Notes
- The inline comment says the node-redis errors each report `.name === 'Error'`. The test uses the real classes for that reason, so the implementation can't be checked against stand-in errors with a custom name.
- Both `configuredRedisUrl` tests set `NODE_REDIS_URL` to `undefined`. This keeps a preset full URL from overriding the host/port/password assembly under test. The test file does not show how `NODE_REDIS_URL` is used when it is set.
