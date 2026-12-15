---
source: tests/unit/support/test-environment.test.ts
source_sha256: 7952d10e6742a1ea7b8ebb560fbebf3af9b07ca45e0184b8fbd1602b27dda32d
context_sha256: d051bcd556783a9117a8a212a5eb99f8c6f86e72b776093e985d4897c28f3bb3
generated_at: 2026-12-14T16:53:28.726795+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/test-environment.test.ts

## Purpose
Unit tests for the custom jest environment in `tests/support/test-environment.ts`. Its central promise is that nothing a test file registered (timers, intervals, performance observers) keeps running after the file ends, because a live callback would pin the file's whole VM context in memory. Each case builds a real environment, starts something through it, tears it down, and checks the callback never runs again. Further cases cover Stryker coverage records being moved out of the file's realm, and a GC run at teardown.

## Key elements
- `createEnvironment()`: constructs a real `TestEnvironment` with only the config `jest-environment-node` reads (`projectConfig` with empty `testEnvironmentOptions`/`globals`/`fakeTimers`, empty `globalConfig`, `testPath: __filename`), calls `setup()`, and returns it.
- `settle(ms = SETTLE_MS)`: waits on the real clock (not the environment's) so the wait itself is never swept. `SETTLE_MS` is 40 ms.
- `EnvironmentArguments`: type alias for the environment constructor's two arguments, used to type the stubs.
- Test cases in `describe('TestEnvironment')`:
  - An uncleared `setInterval` stops ticking after teardown.
  - A pending `setTimeout` is cancelled by teardown.
  - The file's own timers still work during the file: arguments are passed through, `clearTimeout` works.
  - `promisify(setTimeout)` still resolves to its value.
  - A `PerformanceObserver` that was never disconnected stops receiving marks after teardown.
  - Stryker's `mutantCoverage` records created in another realm (`runInNewContext`) are replaced by equal copies with `Object.prototype` prototypes, with values intact.
  - A coverage record already in this realm is kept by identity, and a renamed namespace set through `__strykerGlobalNamespace__` is honoured.
  - `globalThis.gc` is called exactly once at teardown when present.

## Relationships
- `tests/support/test-environment.ts` (imported as `@tests/test-environment`): the class under test. The tests construct it, call its `setup()` and `teardown()`, and start timers and set the Stryker namespace on the environment it produces.
- `tests/support/stub.ts` (imported as `@tests/stub`): provides `asStub`, used to cast partial config objects to the constructor's argument types.

## Notes
- The performance-observer case uses the real `PerformanceObserver` and `performance` from `node:perf_hooks`, not the environment's.
- The GC test temporarily replaces `globalThis.gc` with a `jest.fn()` and restores the original afterwards, so it does not need `--expose-gc` to run.
- The Stryker tests set `__stryker__` (or the renamed namespace) directly on the environment's global with `Reflect.set`.
