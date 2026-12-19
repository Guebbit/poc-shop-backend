---
source: src/infrastructure/runtime/readiness.ts
source_sha256: 410f988f15ecfd838ce3d03f72bd81d5cbc61a9977fe1880e89e5e2faf598409
context_sha256: 7584e099229abd85b5156f89a425d0cf3ecb589b403714b8d966d254705e1629
generated_at: 2026-12-19T11:05:52.896838+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/readiness.ts

## Purpose
Holds the process-level state that `GET /readyz` reads. That state is the lifecycle phase (booting, listening or draining) plus a live check of the database connection. It is the synchronous read side of readiness. `server-lifecycle.ts` sequences the shutdown steps but exposes no queryable state, so this file fills that gap. It does no I/O beyond reading a Mongoose property.

## Key elements
- `ServerPhase` (private type): `'booting' | 'listening' | 'draining'`. The process only moves forward through these.
- `phase` (module-level variable): starts as `'booting'`. Only the two `mark*` functions change it.
- `markServerListening()`: moves `booting` to `listening`. It does nothing in any other phase.
- `markServerDraining()`: sets the phase to `draining` unconditionally.
- `isServerDraining()`: returns a boolean that is set once a shutdown signal has arrived (phase is `draining`).
- `isServerReady()`: returns a boolean that is set only when the phase is `listening` and `connection.readyState` equals `mongoose.ConnectionStates.connected`.

## Relationships
- **`src/app.ts`**: `createApp()`'s `start` calls `markServerListening()` right after `listenOn` resolves.
- **`src/infrastructure/runtime/server-lifecycle.ts`**: `createShutdownHandler` calls `markServerDraining()` before teardown starts.
- **`src/infrastructure/runtime/database.ts`**: supplies the `connection` whose `readyState` `isServerReady()` checks.
- **`src/app/system-routes.ts`**: the `/readyz` handler is the consumer of `isServerReady()`. It answers 503 when the instance is not ready.
- **`src/infrastructure/http/middlewares/connection-close.ts`**: `closeWhileDraining` reads `isServerDraining()` on each response and tells clients not to reuse their connection.
- **`src/infrastructure/http/sse.ts`**: appears as a graph neighbor, but the file shows no interaction.
- **Tests**: `tests/unit/infrastructure/runtime/readiness.test.ts` covers the module directly. The shutdown-signal unit test, the integration tests (`app-health`, `app-without-modules`), the contract test `system.test.ts` and the fuzz tests are related neighbors. The file content does not show how they use it.

## Notes
- `markServerListening()` only moves out of `booting`. If a shutdown signal arrives while boot is still running and boot finishes within `NODE_SHUTDOWN_DELAY_MS`, an unconditional set would flip a draining process back to ready. `/readyz` would then answer 200 on a process that is closing.
- `booting` and `draining` both make `isServerReady()` return a falsy result whatever the database state. A load balancer therefore sees both ends of the process lifecycle.
- During draining the listener stays open for `NODE_SHUTDOWN_DELAY_MS`, so probes get to see the 503.
- The state is module-level, so it is shared per process and not per app instance.
