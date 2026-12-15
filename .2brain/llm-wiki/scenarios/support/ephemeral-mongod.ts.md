---
source: scenarios/support/ephemeral-mongod.ts
source_sha256: 451f210f7e357df2047d7ed2228e91bff3877e4c70a0e19f713540bd68ece3f9
context_sha256: db264a0923ec54c663fb177db64c2a0a0bb74159fcd9ed4dd8d633ac23ff5cd8
generated_at: 2026-12-15T05:54:13.086054+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/ephemeral-mongod.ts

## Purpose
Actually starts an in-process `mongod` using `mongodb-memory-server`. It is the half of `startEphemeralMongo` that has to live outside `src/`. `mongodb-memory-server` is a devDependency, and the `not-to-dev-dep` rule bars `src/` from reaching it. One copy serves the scenario runner and the test setup code.

## Key elements
- **`startInProcessMongod(databasePath)`** is the only export. It returns a `Promise<EphemeralMongo>`.
  - It starts a single-member `MongoMemoryReplSet` with `count: 1` and `storageEngine: 'wiredTiger'`. A replica set is needed because a standalone `mongod` refuses `startTransaction()`.
  - It sets `configSettings.heartbeatIntervalMillis: 250`. The library hard-codes a 500 ms election timeout, and server 9.0 refuses that value paired with the default 2000 ms heartbeat.
  - When `databasePath` is given, it is passed as the member's `dbPath`. Otherwise the library picks a temp directory.
  - It retries `create()` once if the error message contains `already in use`. The library picks a free port, closes it, then starts on it, so another process can take the port in between.
  - It races the creation (both attempts together) against a 120 s timeout (`CREATE_SERVER_TIMEOUT_MS`). The timeout error points at a stale lock file in the `mongodb-binaries` cache directory under the home directory.
  - On any failure it logs `Ephemeral mongod failed to start.` through `logger.error` and calls `process.exit(1)`. The returned promise never rejects.
  - The timer is cleared in `finally`.
- **`toEphemeralMongo`** (private) maps the server to `{ uri: server.getUri(), stop }`. `stop` resolves to `undefined`.
- **`CREATE_SERVER_TIMEOUT_MS`** (private) is 120,000 ms.

## Relationships
- `scenarios/support/ephemeral-mongo.ts` supplies the `EphemeralMongo` type (type-only import). This file is the real-`mongod` half of its `startEphemeralMongo`.
- `src/infrastructure/adapters/logger.ts` supplies `logger`, used to report startup failure.
- The module doc says it is shared by `scenarios/run-server.ts`, `tests/support/global-setup.ts` and `tests/replicas/support/copies.ts`. `tests/` may import `scenarios/`, so one copy serves all three.
- `tests/integration/ephemeral-mongod.test.ts` and `tests/integration/mongo-down-fails-fast.test.ts` are related test files for this module's behavior. The file content shows no further detail about them.

## Notes
- The logger is imported by a relative path rather than the `@infrastructure` alias. `tests/support/global-setup.ts` is loaded by jest outside its module resolution, so `moduleNameMapper` does not apply there. The alias would pass `tsc` and `eslint` but fail at runtime.
- The 120 s timeout exists because `mongodb-memory-server`'s lock on the shared, machine-wide `mongodb-binaries` cache has no timeout of its own. If the lock-holding pid was killed and later reused by another process, the wait never ends and prints nothing.
- Failures call `process.exit(1)` rather than throwing, so callers cannot catch a startup failure.
