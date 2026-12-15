---
source: tests/unit/infrastructure/runtime/shutdown-signal.test.ts
source_sha256: 215cbe5f34fc8aa6d26ccd0c99e53259c1459ec9470377da77797bbbeb129110
context_sha256: 1d13ed48c139befaf3e6d5bcef391b9a4e82b64050f1195ef8928cfb54db47f3
generated_at: 2026-12-14T16:30:43.048339+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/runtime/shutdown-signal.test.ts

## Purpose
Unit tests for the shutdown-signal path of `createShutdownHandler`: what happens at the signal, in what order, and how a second signal is treated. All adapters are stubbed and the clock is faked, so the lame-duck delay and the forced-exit deadline are tested to the exact millisecond.

## Key elements
- **Module mocks**: stubs `queue` (`stopQueue`, `stopConsuming`), `readiness` (`markServerDraining`), and the database, cache, pubsub, idempotency, limits-redis, i18n, analytics and otel-sdk teardown functions.
- **`node:timers/promises` mock**: re-implements `setTimeout` on top of the global timer, because Jest fake timers don't cover the `node:timers/promises` version.
- **`DELAY_MS` (5000) / `TIMEOUT_MS` (10_000)**: the lame-duck delay and teardown budget, set through `setEnvironment` as `NODE_SHUTDOWN_DELAY_MS` and `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS`.
- **`calls` / `exit`**: `calls` is an ordered log of what the stubs did. `exit` is a spy on `process.exit` that does nothing.
- **`recordingStop()`**: a teardown stub that logs `'stopped'` and resolves.
- **`describe('SHUTDOWN_SHARES')`**: asserts the shares sum to less than 1, which leaves part of the budget for the stores that close after the steps.
- **`describe('createShutdownHandler')`** cases:
  - At the signal it marks the server draining and cancels consumers, then tears down only after the delay.
  - It does not wait on a `stopConsuming` that never resolves.
  - It exits 0 when the teardown completes.
  - With a delay of 0, the teardown starts on the next tick.
  - Repeated signals trigger one teardown, one drain and one consumer cancel.
  - A teardown that never ends forces exit 1 at delay + budget (not before).
  - A teardown that rejects exits 1.

## Relationships
- Tests `createShutdownHandler` and `SHUTDOWN_SHARES` from `src/infrastructure/runtime/server-lifecycle.ts`.
- Mocks `src/infrastructure/adapters/queue.ts` and asserts on `stopConsuming`: it is called once at the signal and is not awaited before the teardown.
- Mocks `src/infrastructure/runtime/readiness.ts` and asserts on `markServerDraining`, which must be called at the signal and only once.
- Uses `setEnvironment` from `tests/support/environment.ts` (imported as `@tests/environment`) to set the delay and timeout env vars.

## Notes
- The stubs for the other adapters (database, cache, pubsub and so on) are never asserted on. They are mocked only so that importing the lifecycle module has no side effects.
- Timing is driven with `jest.advanceTimersByTimeAsync`. Cases check the state at `N - 1` ms and then at `N` ms to pin the boundaries.
- `process.exit` is mocked and restored in `afterEach`, so the tests never exit the runner.
