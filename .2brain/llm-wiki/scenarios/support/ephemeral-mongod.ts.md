---
source: scenarios/support/ephemeral-mongod.ts
generated_at: 2026-12-14T10:10:04.709191+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/ephemeral-mongod.ts

## Purpose
Actually starts an in-process `mongod` for the `EphemeralMongo` abstraction declared in `scenarios/support/ephemeral-mongo.ts`. It lives outside `src/` because `mongodb-memory-server` is a devDependency and the `not-to-dev-dep` rule bars `src/` from importing one. A single copy serves `scenarios/run-server.ts`, `tests/support/global-setup.ts` and `tests/replicas/support/copies.ts`.

## Key elements
- `startInProcessMongod(databasePath)` is the only export. It returns a `Promise<EphemeralMongo>` (`uri` and `stop()`).
  - It starts a single-member `MongoMemoryReplSet` (`count: 1`, `storageEngine: 'wiredTiger'`). A replica set is needed because a standalone `mongod` refuses `startTransaction()`.
  - `databasePath` is passed as `instanceOpts[0].dbPath`. When it is `undefined`, the library picks a temp directory.
  - `configSettings.heartbeatIntervalMillis: 250` keeps the heartbeat below the library's hard-coded 500 ms election timeout. Server 9.0 refuses the default pairing.
  - It retries `create()` once if the error message includes `already in use`. This covers the race where the library's free port is taken before `mongod` binds it.
  - It races the start against a 120 s timeout (`CREATE_SERVER_TIMEOUT_MS`). The timeout error points to a stale lock file under `~/.cache/mongodb-binaries/`.
  - On any failure it logs `Ephemeral mongod failed to start.` via `logger.error`, then calls `process.exit(1)`. It does not reject. `finally` clears the timer.
- `toEphemeralMongo` (internal) adapts `MongoMemoryReplSet` to `EphemeralMongo`: `uri` comes from `getUri()`, and `stop()` resolves with no value.

## Relationships
- `scenarios/support/ephemeral-mongo.ts` provides the `EphemeralMongo` type, which this file imports as a type only. This file supplies the real start-up half.
- `src/infrastructure/adapters/logger.ts` provides the `logger` used to report start-up failure.
- `scenarios/run-server.ts`, `tests/support/global-setup.ts` and `tests/replicas/support/copies.ts` are the shared callers named in the module doc.
- `tests/integration/ephemeral-mongod.test.ts` and `tests/integration/mongo-down-fails-fast.test.ts` are integration tests in the graph neighbors. The file content does not show how they use it.

## Notes
- The logger is imported by relative path, not the `@infrastructure` alias. `global-setup.ts` is loaded by jest outside normal module resolution, so `moduleNameMapper` does not apply. An alias would pass `tsc` and `eslint` but fail at runtime.
- The 120 s timeout targets a stall in the library's machine-wide binary-cache lock (under `~/.cache/mongodb-binaries`). The lock polls for a pid to die and never ends if that pid was reused after a kill (OOM, SIGKILL, canceled session). It is not meant for slow downloads.
- The timeout covers both the first attempt and the retry, since the retry runs inside the race.
- Failure terminates the process, so callers never see a rejected promise.
