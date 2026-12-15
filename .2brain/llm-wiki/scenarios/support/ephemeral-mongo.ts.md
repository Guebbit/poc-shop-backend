---
source: scenarios/support/ephemeral-mongo.ts
source_sha256: a756b88aea97b5fba196af5b76259f746a0cd4c65db3e135cd113b82c138580b
context_sha256: ee43795b450caad96df442bd0ab30fae13148beea9fb3488ffe86590966abd28
generated_at: 2026-12-14T10:09:50.125621+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/ephemeral-mongo.ts

## Purpose
Decides where a test suite or the demo profile gets its Mongo. It uses an external server if `NODE_TEST_MONGO_URI` is set. Otherwise it starts an in-process `mongod` through a starter function that the caller supplies. This file contains only the branching. It does not start anything itself. It mirrors `startRedis()` in `tests/replicas/support/redis.ts`.

## Key elements
- **`EphemeralMongo`** (interface): `{ uri, stop }`. `uri` is the connection string, and `stop()` shuts the server down and removes its data.
- **`startEphemeralMongo({ dbPath?, startInProcess })`**: resolves an `EphemeralMongo`.
  - **External path:** if `NODE_TEST_MONGO_URI` is set and non-blank after trimming, it logs and returns that URI with a no-op `stop`. `startInProcess` is never called.
  - **In-process path:** it calls `usePreinstalledBinary()`, logs, then returns `startInProcess(dbPath)`.
  - `dbPath` is where the in-process server keeps its data. It is ignored on the external path, and the caller owns the directory's lifecycle.
- **`usePreinstalledBinary()`** (private): if `MONGOMS_SYSTEM_BINARY` names a file that exists, it sets `MONGOMS_SYSTEM_BINARY_VERSION_CHECK=false` and `MONGOMS_MD5_CHECK=false`. This lets `mongodb-memory-server` skip its first-run download. If the variable is unset or the file is missing, it does nothing.

## Relationships
- **`scenarios/support/ephemeral-mongod.ts`**: supplies `startInProcessMongod`, the real `startInProcess` implementation. This file deliberately does not import it.
- **`scenarios/run-server.ts`**, **`tests/support/global-setup.ts`**, **`tests/replicas/support/copies.ts`**: callers. Each passes `startInProcessMongod` itself.
- **`tests/unit/scenarios/ephemeral-mongo.test.ts`**: the unit test. It passes a fake `startInProcess`.
- **`tests/integration/mongo-down-fails-fast.test.ts`**: a graph neighbor. The file's content does not show how the two interact.
- **`src/infrastructure/adapters/logger.ts`**: provides `logger`, used for the `[mongo] external` and `[mongo] ephemeral` info lines.

## Notes
- `startInProcess` is intentionally required, with no default. A static import of `./ephemeral-mongod` would pull `mongodb-memory-server` into the unit test's dependency graph. That would break the reachability-based `unit-layer-stays-database-free` rule in `.dependency-cruiser.cjs`.
- The logger is imported by relative path rather than the `@infrastructure` alias. `tests/support/global-setup.ts` loads this module outside jest's `moduleNameMapper`, so the alias would pass `tsc` and `eslint` but fail at runtime.
- `usePreinstalledBinary()` must run in the same process as `startInProcess`, and before it. Otherwise the library reads the env vars too late.
- There is intentionally no container-per-run branch. It would make a container engine mandatory to run a test.
