---
source: tests/integration/mongo-down-fails-fast.test.ts
generated_at: 2026-12-14T15:43:49.671798+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/mongo-down-fails-fast.test.ts

## Purpose
Integration test verifying that when MongoDB goes away while the app is running, a read request is answered with a 503 (plus `Retry-After`) within seconds rather than waiting for the driver's 30 s server-selection timeout. It uses its own `mongod` instead of the suite's shared one because the test stops the server.

## Key elements
- `ANSWER_BUDGET_MS` (6000): upper bound for the whole response time; the server-selection limit is 5 s.
- `server`: the `EphemeralMongo` instance this test owns; set to `undefined` once stopped.
- `beforeAll` (120 s timeout):
  - Starts an in-process mongod via `startInProcessMongod(undefined)`.
  - Points `NODE_DB_URI` at it via `setEnvironment`.
  - Spies on `mongoose.connect` so every call merges in `JEST_DRIVER_OPTIONS`.
  - Boots the app with `createApp().boot()`, opening the connection the way the web process does.
- `afterAll`: calls `stopDatabase()`, then stops the server if it is still running.
- Test `answers a read with 503 and Retry-After inside the server-selection limit` (30 s timeout):
  - Stops the mongod.
  - Issues `GET /notes/65dc8a99604c307b702b5ccc`.
  - Asserts status 503, a defined `retry-after` header, elapsed time under `ANSWER_BUDGET_MS`, and `mongoose.connection.readyState !== 1`.

## Relationships
- `scenarios/support/ephemeral-mongod.ts`: supplies `startInProcessMongod`, which launches the dedicated mongod.
- `scenarios/support/ephemeral-mongo.ts`: supplies the `EphemeralMongo` type (`uri`, `stop()`).
- `src/app.ts`: `createApp().boot()` starts the app under test.
- `src/infrastructure/runtime/database.ts`: `stopDatabase` is used for teardown.
- `tests/support/environment.ts`: `setEnvironment` sets `NODE_DB_URI`.
- `tests/support/database.ts`: `JEST_DRIVER_OPTIONS` are the driver options merged into the spied `mongoose.connect` calls.
- `tests/support/api.ts`: `api()` is the HTTP client used to send the request.

## Notes
- The connection is opened before the server is stopped. A connection that never opened would retry for minutes at boot, which is a different behaviour.
- `JEST_DRIVER_OPTIONS` is needed because jest's sandbox must hand the driver's `os` in alongside the options, or the handshake never completes. `start()` keeps its own options.
- `server` is cleared after the in-test stop, so `afterAll` does not stop it a second time.
