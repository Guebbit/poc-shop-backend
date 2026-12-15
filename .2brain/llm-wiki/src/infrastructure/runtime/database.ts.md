---
source: src/infrastructure/runtime/database.ts
source_sha256: 2ae321b8671984d6c41d2596a3b7ef30b0f832011a6875093bed42585998a52f
context_sha256: 4870246cad70693985896663bac42219b3abf5f7b1dabb3e470b3757a740eaf1
generated_at: 2026-12-14T11:15:03.621083+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/database.ts

## Purpose
Owns the MongoDB connection lifecycle through the Mongoose singleton. It applies process-wide Mongoose settings, connects with retry and backoff, watches for connection loss and recovery, and disconnects on shutdown. The demo profile's snapshot machinery lives in `scenarios/support/database-snapshot.ts`, not here.

## Key elements
- `COMMAND_MONITORING`: the connect option `{ monitorCommands: true }`. It makes the driver emit command events, which `command-metrics.ts` times.
- `isPermanentConnectError(error)`: returns true for `MongoParseError`, `MongoInvalidArgumentError`, or Mongo error code 18 (authentication failed). These are configuration faults, so retrying is pointless.
- `JOB_MAX_TIME_MS`: the per-query server-side limit for scheduled jobs, `10 * MINUTE_MS`.
- `WEB_SERVER_SELECTION_TIMEOUT_MS`: 5000 ms. The web process uses it so an outage becomes a 503 instead of a 30 s hang. Workers and jobs keep the driver's 30 s.
- `getDatabaseUri()`: returns `NODE_DB_URI` if it is truthy. Otherwise it builds a URI from `NODE_MONGODB_HOST`, `NODE_MONGODB_PORT` and `NODE_MONGODB_NAME`.
- `configureMongoose(maxTimeMs?)`:
  - It calls `applyMongooseDefaults()`.
  - It turns `autoIndex` off unless `isRelaxedEnvironment()` is true.
  - It sets the global `maxTimeMS`, defaulting to `NODE_MONGO_MAX_TIME_MS`.
- `start(maxTimeMs?, serverSelectionTimeoutMs?)`:
  - It configures Mongoose and builds the connect options.
  - It starts `watchConnection()` and connects with exponential backoff.
  - Backoff is 1 s doubling, capped at 30 s, for at most 10 attempts.
  - It resolves after calling `observeDatabaseCommands(mongoose.connection)`.
  - Permanent errors fail immediately. Once attempts run out it throws `DB connection failed after 10 attempts`.
- `startJob()`: `start(JOB_MAX_TIME_MS)`, for reapers, sweeps and one-shot scripts.
- `stopDatabase()`: sets a `stopping` flag, calls `mongoose.disconnect()`, and logs and absorbs any rejection so the rest of shutdown can continue.
- `watchConnection()` (internal): attaches `disconnected` and `reconnected` listeners once, guarded by the `watching` flag. It does not log `disconnected` while `stopping` is set.

The file continues past `stopDatabase`'s `.finally(...)`, and I can't see that part.

## Relationships
- `@infrastructure/adapters/logger`: logs retry warnings, connection loss and restore, and disconnect failures.
- `@infrastructure/runtime/config`: supplies `databaseConfig()` and `isRelaxedEnvironment()`.
- `@infrastructure/runtime/mongoose-defaults`: `applyMongooseDefaults()` runs inside `configureMongoose`.
- `src/infrastructure/persistence/command-metrics.ts`: `observeDatabaseCommands` is called after a successful connect, and it consumes the events enabled by `COMMAND_MONITORING`.
- `src/domain-primitives/time.ts`: provides `MINUTE_MS`.
- `src/app.ts` and `src/app/process-boot.ts`: neighbors in the dependency graph, likely boot-time consumers of `start` and `stopDatabase`. The visible code doesn't show how they call it.
- `scripts/db/*` and `scripts/ops/*` (`index-sync.ts`, `sync-indexes.ts`, `reapply-erasures.ts`, `reencrypt.ts`, `run-job.ts`, `zammad-*.ts`): script neighbors that depend on this module. The doc comments say every cron script shares the `autoIndex` guard, and `sync-indexes.ts` is named there. The exact call sites aren't visible.
- `scenarios/support/database-snapshot.ts` and `scenarios/support/doubles/payments/levers.ts`: scenario-support neighbors. The snapshot file is named in the header as a separate concern.
- `docs/understand/defences/denial-of-service.md`: documentation neighbor.

## Notes
- An empty `NODE_DB_URI` falls through to the host, port and name fragments on purpose. `npm run host` relies on this, and `tests/unit/scripts/db/host-scripts.test.ts` pins the behavior.
- If the URI's query string already sets `serverSelectionTimeoutMS` (case-insensitive), the programmatic value is not passed. Client options would otherwise override the operator's setting. The query is parsed by hand because `new URL()` throws on multi-host URIs.
- `maxTimeMS` is applied to reads and `findOneAndX`, and a query that sets its own value (even `0`) keeps it. It does not cover `save`, `insertMany`, `bulkWrite`, `updateOne`, `updateMany`, `deleteMany` or raw `collection.*` calls. Multi-document writes are deliberately left out, because killing one mid-way would leave it half-applied. A killed query surfaces as a 503 `QUERY_TIMEOUT`.
- `autoIndex` is only ever turned off, in non-relaxed environments. It is never forced on.
- The retry logic uses an explicit promise chain, not `async`/`await`, following the codebase convention. The wait uses `node:timers/promises` `setTimeout`, so the event loop and health checks keep running.
- `// Stryker disable/restore` comments exclude the logging calls from mutation testing.
