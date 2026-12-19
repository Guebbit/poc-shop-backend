---
source: src/infrastructure/runtime/database.ts
source_sha256: 2ae321b8671984d6c41d2596a3b7ef30b0f832011a6875093bed42585998a52f
context_sha256: 16d416a57e859295a030ad21352aa319198fcc55434bcda81039a3bef33f9d56
generated_at: 2026-12-19T11:05:22.275258+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/database.ts

## Purpose
Owns the MongoDB connection lifecycle for the app through Mongoose. It applies process-wide Mongoose settings, builds the connection URI, connects with exponential-backoff retry, logs connection drops and recoveries, and shuts the connection down. The demo profile's snapshot machinery (empty, capture, restore) lives in `scenarios/support/database-snapshot.ts`, not here.

## Key elements
- `start(maxTimeMs?, serverSelectionTimeoutMs?)`: calls `configureMongoose`, builds connect options, attaches connection watchers, and connects with retry. After a successful connect it calls `observeDatabaseCommands(mongoose.connection)` and resolves with no value.
  - It makes up to `MAX_RETRIES` (10) attempts. The delay starts at 1s, doubles each attempt, and is capped at 30s. Waiting uses `node:timers/promises` `setTimeout`.
  - It throws once attempts run out.
  - It throws immediately, with no retry, when `isPermanentConnectError` matches.
  - It is written as a recursive promise chain, not `async`/`await`.
- `startJob()`: `start(JOB_MAX_TIME_MS)`, for scheduled jobs and one-shot scripts.
- `stopDatabase()`: sets a `stopping` flag, then calls `mongoose.disconnect()`. Rejections are logged and swallowed so the rest of the shutdown chain keeps running. A `.finally` follows, but the file content is cut off there.
- `configureMongoose(maxTimeMs?)`: calls `applyMongooseDefaults()`. It sets the global `autoIndex` option to `false` unless `isRelaxedEnvironment()` is true. It also sets the global `maxTimeMS`, which defaults to `NODE_MONGO_MAX_TIME_MS`.
- `getDatabaseUri()`: returns `NODE_DB_URI` if it is non-empty. Otherwise it builds `mongodb://host:port/name` from `NODE_MONGODB_HOST`, `NODE_MONGODB_PORT` and `NODE_MONGODB_NAME`.
- `isPermanentConnectError(error)`: true for `MongoParseError`, `MongoInvalidArgumentError`, or error code 18 (authentication failed).
- `COMMAND_MONITORING`: `{ monitorCommands: true }`, passed to `connect()` so the driver emits command events.
- `JOB_MAX_TIME_MS`: 10 minutes, the per-query limit for scheduled jobs.
- `WEB_SERVER_SELECTION_TIMEOUT_MS`: 5000 ms, the server-selection timeout intended for the web process. The driver's default is 30s.
- Private helpers:
  - `uriSetsServerSelectionTimeout` checks the URI's query string by hand for `serverSelectionTimeoutMS`, case-insensitively.
  - `watchConnection` attaches the `disconnected` and `reconnected` log listeners once.

## Relationships
- `@infrastructure/runtime/config`: supplies `databaseConfig()` (URI parts and `NODE_MONGO_MAX_TIME_MS`) and `isRelaxedEnvironment()`.
- `@infrastructure/adapters/logger`: used for retry warnings, connection lost/restored messages and disconnect failures.
- `@infrastructure/persistence/command-metrics`: `observeDatabaseCommands` times the commands that `COMMAND_MONITORING` makes the driver emit.
- `@domain-primitives/time`: provides `MINUTE_MS`, used for `JOB_MAX_TIME_MS`.
- `@infrastructure/runtime/mongoose-defaults`: `applyMongooseDefaults()` is called from `configureMongoose`.
- `src/app.ts` and `src/app/process-boot.ts`: the application boot path that starts and stops the connection. This follows from the dependency graph and the "boot sequence" comments; the callers' code is not shown.
- `scripts/db/*` and `scripts/ops/*` (`sync-indexes`, `index-sync`, `run-job`, `reencrypt`, `reapply-erasures`, `zammad-*`): script entry points that depend on this module for their database connection. The doc comments name `scripts/db/sync-indexes.ts` and the cron scripts.
- `scenarios/support/database-snapshot.ts` and `scenarios/support/doubles/payments/levers.ts`: scenario support code that depends on this module. The snapshot module is the separate concern named in the header.

## Notes
- An empty `NODE_DB_URI` deliberately falls through to the host/port/name fragments. `npm run host` relies on this, and `tests/unit/scripts/db/host-scripts.test.ts` pins the behavior.
- `maxTimeMS` is applied only to reads and `findOneAndX`. It is not applied to `save`, `insertMany`, `bulkWrite`, `updateOne`/`updateMany`/`deleteMany` or raw `collection.*` calls. Multi-document writes are left out on purpose, so a kill cannot leave one half-applied.
- A query killed by `maxTimeMS` is reported as a 503 `QUERY_TIMEOUT` by `src/infrastructure/http/errors.ts#databaseErrorInterpreter`.
- `start` never turns `autoIndex` on. Outside production, Mongoose's own default (on) applies.
- A `serverSelectionTimeoutMs` argument is ignored when the URI already sets `serverSelectionTimeoutMS`, because client options would otherwise override the operator's setting.
- `// Stryker disable/restore` comments exclude the logging calls from mutation testing.
