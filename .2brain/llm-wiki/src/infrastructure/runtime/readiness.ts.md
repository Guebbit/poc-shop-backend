---
source: src/infrastructure/runtime/readiness.ts
source_sha256: 410f988f15ecfd838ce3d03f72bd81d5cbc61a9977fe1880e89e5e2faf598409
<<<<<<< HEAD
context_sha256: 1c8bc0b27f7273b8b9e9bebed26c380e4c0ed6cfeacbb4011e2b37a43863ee4d
generated_at: 2026-12-14T11:15:48.625779+00:00
=======
context_sha256: 7584e099229abd85b5156f89a425d0cf3ecb589b403714b8d966d254705e1629
generated_at: 2026-12-19T06:15:10.548918+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/readiness.ts

## Purpose
<<<<<<< HEAD
Holds the process-lifecycle state that `GET /readyz` reads. The state is three things: whether the process has finished booting, whether it has started draining for shutdown, and whether the database is reachable. It is separate from `server-lifecycle.ts`, which sequences the stop steps but exposes no state to query. Everything here is a synchronous read with no I/O beyond a Mongoose property lookup.

## Key elements
- `ServerPhase` (internal type): `'booting' | 'listening' | 'draining'`. The module-level `phase` starts at `'booting'` and only moves forward.
- `markServerListening()`: moves `booting` to `listening` and does nothing in any other phase. Calling it after a shutdown signal therefore cannot flip a draining process back to ready.
- `markServerDraining()`: sets the phase to `draining` unconditionally.
- `isServerDraining()`: returns whether a shutdown signal has arrived, that is, whether the phase is `draining`.
- `isServerReady()`: returns a positive result only when the phase is `listening` and `connection.readyState === mongoose.ConnectionStates.connected`. It is the whole decision behind `/readyz`.

## Relationships
- **`src/app.ts`**: `createApp()`'s `start` calls `markServerListening` right after `listenOn` resolves.
- **`server-lifecycle.ts`**: `createShutdownHandler` calls `markServerDraining` before teardown starts.
- **`database.ts`**: provides the `connection` whose `readyState` `isServerReady` checks.
- **`src/app/system-routes.ts`**: the `/readyz` handler is the consumer of `isServerReady`. This is inferred from the module doc, which names `GET /readyz` as the reader.
- **`connection-close.ts`**: the `closeWhileDraining` middleware calls `isServerDraining` on each response so clients are told not to reuse their connection.
- **`sse.ts`**: a graph neighbor, but the file content shows no interaction with it.
- **Tests**: `tests/unit/infrastructure/runtime/readiness.test.ts` covers the module directly. The contract, integration, fuzz, `connection-close`, `sse` and `shutdown-signal` tests are related through the graph.

## Notes
- State is module-global, so there is one phase per process.
- `booting` and `draining` both make `isServerReady` report not ready whatever the database state. A load balancer sees both ends of the lifecycle, not only mid-run failures.
- After `markServerDraining`, `/readyz` answers 503 while the listener stays open for `NODE_SHUTDOWN_DELAY_MS`, so probes can observe the change.
- `markServerListening` only acts from `booting`. This guards against boot finishing within `NODE_SHUTDOWN_DELAY_MS` of a shutdown signal.
=======
Holds the process-level state that `GET /readyz` reads. That state is whether the process has finished booting, whether it has started draining for shutdown, and whether the database connection is live. It is separate from `server-lifecycle.ts`, which sequences the stop steps but exposes no queryable state. This file is the synchronous read side for HTTP handlers. Its only I/O is reading a Mongoose property.

## Key elements
- **`phase`** (module-private): `'booting' | 'listening' | 'draining'`. It starts as `'booting'` and only moves forward.
- **`markServerListening()`**: moves `booting` to `listening`. It does nothing in any other phase.
- **`markServerDraining()`**: sets the phase to `draining` unconditionally.
- **`isServerDraining()`**: returns whether a shutdown signal has arrived (the phase is `draining`).
- **`isServerReady()`**: reports ready only when the phase is `listening` and `connection.readyState` equals `mongoose.ConnectionStates.connected`. This is the whole `GET /readyz` decision.

## Relationships
- **`src/app.ts`**: `createApp()`'s `start` calls `markServerListening()` right after `listenOn` resolves.
- **`server-lifecycle.ts`**: `createShutdownHandler` calls `markServerDraining()` before teardown starts.
- **`connection-close.ts`**: the `closeWhileDraining` middleware calls `isServerDraining()` on each response. It uses the result to tell clients not to reuse their connection.
- **`src/app/system-routes.ts`**: the readiness endpoint is the consumer of `isServerReady()`.
- **`database.ts`**: supplies the Mongoose `connection` whose `readyState` is checked.
- **`sse.ts`**: appears as a graph neighbor. The file content shows no direct interaction.
- **Tests**: `tests/unit/infrastructure/runtime/readiness.test.ts` covers this module directly. Contract, integration and fuzz tests exercise it through the app.

## Notes
- `markServerListening` deliberately moves only `booting`. A shutdown signal can arrive during boot. If boot then finished within `NODE_SHUTDOWN_DELAY_MS`, an unconditional set would flip a draining process back to ready, and `/readyz` would return 200 on a closing process.
- While draining, `GET /readyz` returns 503. The listener stays open for `NODE_SHUTDOWN_DELAY_MS` so probes can observe this.
- `isServerReady()` is false during both `booting` and `draining`, whatever the database state. A load balancer therefore sees both ends of the process lifecycle.
- The state is module-level, so there is one phase per process.
>>>>>>> core
