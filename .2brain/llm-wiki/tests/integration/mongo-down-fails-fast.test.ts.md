---
source: tests/integration/mongo-down-fails-fast.test.ts
source_sha256: 931e69e6391de09ad23dcb67ff74cc6702db33bf16a3c8273fed93fd35e196d8
context_sha256: cc0ac0179026863d6b0e99fe71cbf618631be9f162ac26bd3c85dd3978ad7e5b
generated_at: 2026-12-15T06:39:54.922229+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/mongo-down-fails-fast.test.ts

## Purpose
Integration test verifying that when MongoDB disappears while the app is running, a read request is answered with a 503 and a `Retry-After` header within seconds. It must not wait out the driver's 30 s server-selection timeout. The test owns its own `mongod` because it stops it mid-test.

## Key elements
- `ANSWER_BUDGET_MS` (6000): upper bound for the whole response time. The server-selection limit is 5 s, so this leaves a margin.
- `server`: the `EphemeralMongo` handle for this test's own mongod. It is set to `undefined` once stopped.
- `beforeAll` (120 s timeout):
  - Starts an in-process mongod with `startInProcessMongod(undefined)`.
  - Points `NODE_DB_URI` at it with `setEnvironment`.
  - Spies on `mongoose.connect` to merge `JEST_DRIVER_OPTIONS` into the connect options. Jest's sandbox needs the driver's `os` supplied, or the handshake never completes.
  - Boots the app with `createApp().boot()`, opening the connection the way the web process does.
- `afterAll`: calls `stopDatabase()`, then `server?.stop()`.
- The single test, "answers a read with 503 and Retry-After inside the server-selection limit" (30 s timeout):
  - Stops the mongod.
  - Times a `GET /notes/65dc8a99604c307b702b5ccc` through `api()`.
  - Asserts status 503, a defined `retry-after` header, elapsed time under `ANSWER_BUDGET_MS`, and `mongoose.connection.readyState` not equal to 1 (connected).

## Relationships
- `scenarios/support/ephemeral-mongod.ts`: supplies `startInProcessMongod`, which starts the dedicated mongod.
- `scenarios/support/ephemeral-mongo.ts`: supplies the `EphemeralMongo` type (exposes `uri` and `stop()`).
- `src/app.ts`: `createApp().boot()` starts the real app against that mongod.
- `src/infrastructure/runtime/database.ts`: `stopDatabase` is used for teardown.
- `tests/support/environment.ts`: `setEnvironment` sets `NODE_DB_URI`.
- `tests/support/database.ts`: `JEST_DRIVER_OPTIONS` is merged into the mongoose connect options.
- `tests/support/api.ts`: `api()` is the HTTP client used to issue the request.

## Notes
- The connection must be opened first and the server stopped afterwards. A connection that never opened would retry for minutes at boot, which is a different behaviour.
- The test does not use the suite's shared mongod, because stopping it would break other tests.
- The `mongoose.connect` spy is installed with `jest.spyOn` and is never restored in this file.
