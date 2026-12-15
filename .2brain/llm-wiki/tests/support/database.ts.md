---
source: tests/support/database.ts
source_sha256: 2b5099c2833093c5b48d4035952a72af49e1e7f2cc53b7d6e95d3609510c9cd7
context_sha256: 2fb617b52180903b4b3b781ba1b8228df552a56ebc7b080b9fa60be6ca5ce28b
generated_at: 2026-12-14T15:59:55.551080+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/database.ts

## Purpose

Jest test helpers for connecting each test file to a single shared in-memory MongoDB. `globalSetup` starts one server and publishes its URI in `process.env.NODE_TEST_MONGO_URI`. Each test file then takes its own uniquely named database on that server. This avoids spawning a `mongod` per file, or per mutant under Stryker. Stranded `dbpath` directories from killed workers had consumed tens of GB.

## Key elements

- `JEST_DRIVER_OPTIONS` — `{ runtimeAdapters: { os } }`. Passing the `os` module works around the MongoDB driver's dynamic `import('os')`, which jest's vm sandbox rejects. Without it the handshake would lack its `driver` field. `runtimeAdapters` is marked experimental in driver 7.9.
- `connect()` — Throws if `NODE_TEST_MONGO_URI` is unset. Otherwise it:
  - calls `configureMongoose()`;
  - connects mongoose to a `test-<8 hex chars>` database, spreading in `JEST_DRIVER_OPTIONS` and `COMMAND_MONITORING`;
  - calls `observeDatabaseCommands(mongoose.connection)`;
  - awaits `model.init()` on every registered model, so indexes exist before the first case.
- `disconnect()` — Drops the file's database and closes the connection. The shared server keeps running.
- `clearAll()` — Runs `deleteMany({})` on every collection, without dropping the database or closing the connection.

## Relationships

- Imports `COMMAND_MONITORING` and `configureMongoose` from `src/infrastructure/runtime/database.ts`. Tests therefore get the same Mongoose settings and driver monitoring options as a real process's `start()`.
- Imports `observeDatabaseCommands` from `src/infrastructure/persistence/command-metrics.ts` and attaches it to the test connection.
- `tests/support/setup-test-db.ts` wraps this module. Its `setupTestDb()` calls `connect` from `beforeAll`.
- The broker, integration, scenario (`apply`, `shop`) and `index-sync` test files are the consumers in the graph. They use these helpers directly or through the setup wrapper.

## Notes

- Import this module only under jest, since it relies on `globalSetup` having set the environment variable. The error message names `tests/support/global-setup.ts` as the file that starts the shared server and publishes the URI.
- `connect()` awaits `Model.init()` on purpose. Mongoose builds indexes in the background, and the shared server connects instantly. Without the wait, the `enforces email uniqueness at the database level` test intermittently inserts a duplicate under parallel workers.
- Models must be registered before `connect()` runs. Importing them in the test file does this, because imports run before `beforeAll`.
- Isolation is layered. The database name is unique per file, `clearAll` runs between cases, and `disconnect` drops the database at the end.
- This file bounds disk cost and process count, not memory. Memory stays flat because `tests/support/test-environment.ts` frees each file when it ends.
