---
source: tests/unit/infrastructure/runtime/database.test.ts
generated_at: 2026-12-14T16:29:59.249222+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/runtime/database.test.ts

## Purpose
Unit tests for `src/infrastructure/runtime/database.ts`. They cover which MongoDB connect errors are retried, how Mongoose globals (`maxTimeMS`, `autoIndex`) are configured, how `start()` and `startJob()` pass connect options, and how connection-loss logging behaves. `mongoose.connect` is mocked throughout, so no real database is used.

## Key elements
- **`isPermanentConnectError`**: `MongoParseError`, `MongoInvalidArgumentError` and `MongoServerError` with code 18 count as permanent. `MongoServerSelectionError` does not, so it is retried.
- **Per-query time limit** (`configureMongoose`):
  - It sets the Mongoose global `maxTimeMS`, defaulting to 5000.
  - `NODE_MONGO_MAX_TIME_MS` overrides the default.
  - `start()` applies it before `connect`.
  - `startJob()` uses `JOB_MAX_TIME_MS`, which must exceed 60 s.
- **`start` failure handling**: a permanent error such as `MongoParseError` rejects with `/not retrying/` after a single connect attempt.
- **`start` connect options**:
  - It always passes `monitorCommands: true`.
  - After connecting it calls `observeDatabaseCommands(mongoose.connection)`.
- **Server-selection limit**:
  - `serverSelectionTimeoutMS` is set only when the caller passes a value (`start(undefined, 5000)`).
  - It is omitted for `startJob()`.
  - It is also omitted when the URI already sets it, in single-host or multi-host form and in any letter case.
  - A URI with only other options (e.g. `replicaSet=rs0`) still gets it.
- **`autoIndex`**:
  - `autoIndex` is set to `false` before connecting when `NODE_ENV` is `production` or unset.
  - It is left untouched when `NODE_ENV` is `development`.
- **Connection loss logging**: an unsolicited `disconnected` event produces the warning `MongoDB connection lost.`. The disconnect that `stopDatabase()` causes does not.

## Relationships
- **`src/infrastructure/runtime/database.ts`**: the module under test (`JOB_MAX_TIME_MS`, `configureMongoose`, `isPermanentConnectError`, `start`, `startJob`, `stopDatabase`).
- **`src/infrastructure/persistence/command-metrics.ts`**: its `observeDatabaseCommands` export is replaced with a mock, because the mocked `connect` leaves no driver client for the real observer to listen to. Tests only assert it is called with `mongoose.connection`.
- **`src/infrastructure/adapters/logger.ts`**: the `logger` export is imported and its `warn` method is spied on to check the connection-loss warning.
- **`tests/support/environment.ts`**: imported as `@tests/environment`. `setEnvironment` and `withEnvironmentOverrides` set `NODE_ENV`, `NODE_DB_URI` and `NODE_MONGO_MAX_TIME_MS`.

## Notes
- Several tests assert inside the `connect` mock implementation, so they check that a setting was applied before connecting, not merely at some point during `start()`.
- Mocks are cleaned up inconsistently. Some `describe` blocks use `afterEach(jest.restoreAllMocks)`, while the `start` tests call `mockRestore()` by hand.
- Environment changes go through the `@tests/environment` helpers.
