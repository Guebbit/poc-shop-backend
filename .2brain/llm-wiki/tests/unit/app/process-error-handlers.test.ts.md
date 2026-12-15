---
source: tests/unit/app/process-error-handlers.test.ts
source_sha256: 68122c1c13d8db2e44b6cd4d239cf476af150f25b281f5331a7110d76cf8a391
context_sha256: 44c202ddf8e849b44ef290db774a4005c45ab87f1f55762054cda704b68979c8
generated_at: 2026-12-14T16:09:21.591676+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/process-error-handlers.test.ts

## Purpose
Unit tests for the process-level `uncaughtException` and `unhandledRejection` listeners installed by `installErrorHandling` in `src/app/error-handling.ts`. The file exists to pin two opposing properties for both events: outside a test runner the handlers must always log (and, for exceptions, always exit), while under a test runner they must install nothing, so Jest's own handlers still report failures against the test that caused them.

## Key elements
- `appStub()` — builds a minimal Express-app stub (`{ use: jest.fn() }`) via `asStub`, typed from `installErrorHandling`'s first parameter.
- `removers` + `afterEach` — collects cleanup callbacks for the listeners each case installed. `afterEach` runs them even if the case failed, then calls `jest.restoreAllMocks()`.
- `installUnder(nodeEnv)` — snapshots the existing process listeners, sets `NODE_ENV` via `setEnvironment`, and calls `installErrorHandling`. It returns only the newly added `addedExceptions` and `addedRejections`, and registers their removal. The rejection listeners are cast to `(reason: unknown) => void`.
- `uncaughtException` suite:
  - Under `test`, no listener is added.
  - Under `development` and `production` (`it.each`), exactly one listener is added. Calling it with `new Error('boom')` must call the logger's `error` with `'process.uncaughtException'` and an object holding the Error under `error` and `origin: 'uncaughtException'`, then `process.exit(1)`. `process.exit` is stubbed.
- `unhandledRejection` suite:
  - Under `test`, no listener is added.
  - Under `development` and `production`, exactly one listener is added. Calling it audits `process.unhandledRejection` with the raw reason under `error`. It does not exit.

## Relationships
- `src/app/error-handling.ts` — the unit under test. Only `installErrorHandling` is exercised.
- `src/infrastructure/adapters/logger.ts` — the `auditLogger` export is imported, and its `error` method is spied on and mocked in the `development`/`production` cases. The comments note that `redactFormat` there serializes the raw Error, including name and stack.
- `tests/support/environment.ts` — `setEnvironment` switches `NODE_ENV` per case.
- `tests/support/stub.ts` — `asStub` supplies the Express app stub.

## Notes
- The listeners are real and process-global. A leaked one would silence the runner for the rest of the suite, so cleanup is by exact reference through `removers`.
- `process.exit` is mocked in the exception cases because it would otherwise end the Jest worker.
- The tests assert that the logger call is made with the raw Error object, not a hand-picked `message` or `{name, message}`, so the logger's formatter does the serialization.
- The rejection handler audits and continues, while the exception handler logs and exits. The file's comments explain this by the process state each leaves behind (defined after a rejection, unknown after an exception).
- The header comment records the failure this guards against: an early-returning branch that caught exceptions without logging or exiting, which left the process running silently in an unknown state.
