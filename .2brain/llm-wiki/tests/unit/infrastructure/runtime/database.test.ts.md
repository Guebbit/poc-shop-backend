---
source: tests/unit/infrastructure/runtime/database.test.ts
source_sha256: fe60eb58528ecedfb203adb76c1acc607d8aa4a7678e40f0f872439b70fae54f
context_sha256: 2d8c5762cb7c91cd09bc4124925442635483e746f2114d28729b4d77205ce8ff
generated_at: 2026-12-15T06:44:05.942227+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/runtime/database.test.ts

## Purpose
Unit tests for `src/infrastructure/runtime/database.ts`. They check which MongoDB connect failures are retried, how Mongoose globals are configured (query time limit, `autoIndex`), which options `start()` and `startJob()` pass to `mongoose.connect`, and how connection loss is logged. `mongoose.connect` is always mocked, so no real database is used.

## Key elements
- **`isPermanentConnectError` tests**: `MongoParseError`, `MongoInvalidArgumentError` and `MongoServerError` with code 18 (refused credentials) count as permanent. `MongoServerSelectionError` (server not up yet) does not.
- **Per-query time limit tests**:
  - `configureMongoose()` sets the Mongoose global `maxTimeMS` to 5000 by default.
  - `NODE_MONGO_MAX_TIME_MS` overrides that default.
  - `start()` sets the limit before it calls `connect`.
  - `startJob()` uses `JOB_MAX_TIME_MS` instead, and the test asserts this value is greater than 60 s.
- **`start` tests**:
  - A permanent error fails the boot on the first attempt with a "not retrying" error and no further `connect` calls.
  - `connect` is called with `{ monitorCommands: true }`, and command observation is started afterwards.
  - **Server-selection limit**: `serverSelectionTimeoutMS` is added only when the caller passes one, so `startJob()` leaves it to the driver. It is skipped when the URI already sets it, on single-host and multi-host URIs and case-insensitively (`SERVERSELECTIONTIMEOUTMS`). It is still added when the URI has only other options, such as `replicaSet`.
  - **`autoIndex`**: `autoIndex` is set to `false` before connecting when `NODE_ENV` is `production` or unset. In `development`, `autoIndex` is not touched.
- **Connection loss logging test**: an unrequested `disconnected` event logs a "MongoDB connection lost." warning. The disconnect caused by `stopDatabase()` does not log.

## Relationships
- **`src/infrastructure/runtime/database.ts`**: the module under test. It supplies `JOB_MAX_TIME_MS`, `configureMongoose`, `isPermanentConnectError`, `start`, `startJob` and `stopDatabase`.
- **`src/infrastructure/persistence/command-metrics.ts`**: `observeDatabaseCommands` is replaced with a mock, because the mocked `connect` leaves no driver client for the real observer to listen to. The tests assert it is called with the Mongoose connection.
- **`src/infrastructure/adapters/logger.ts`**: the `logger` export is spied on (its `warn` method) to check the connection-loss message.
- **`tests/support/environment.ts`** (imported as `@tests/environment`): `setEnvironment` and `withEnvironmentOverrides` set or clear `NODE_MONGO_MAX_TIME_MS`, `NODE_DB_URI` and `NODE_ENV`.

## Notes
- Most tests call `connect.mockRestore()` by hand at the end. Two describe blocks use `afterEach(jest.restoreAllMocks)` instead.
- The `autoIndex` comment says the guard applies to every cron process (a reaper, a sweep), not only those that boot through `createApp()`'s `boot`. The test asserts the setting at connect time, because that is when an index would otherwise build.
