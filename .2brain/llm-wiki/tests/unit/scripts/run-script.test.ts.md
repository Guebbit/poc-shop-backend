---
source: tests/unit/scripts/run-script.test.ts
source_sha256: da9bec2995ba42b0e80d6eba44a87c97c2982c1de61c91fce9bcb6d64c1927d0
context_sha256: f8f0d8e718b9401aff43bd79d92568da0a1d9c3c345a07da10b191488e55d431
generated_at: 2026-12-14T16:49:37.549476+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/run-script.test.ts

## Purpose
Unit tests for `runScript` (`scripts/run-script.ts`), the entry-point wrapper for scripts and crontab jobs. It pins four behaviours a bare promise chain lacks: a non-zero exit code on failure, cleanup on the failure path (without it, `scenario:apply` leaves Mongo/Redis sockets open and the process hangs), a logged reason, and a recorded job outcome that health reporting can see.

## Key elements
- **Module mocks** (inline `jest.fn()`s, because `jest.mock` is hoisted above imports):
  - the `logger` (`info`/`warn`/`error`/`debug`)
  - `recordJobOutcome`
  - `assertProcessConfig`
  - `loadDevelopmentDoubles`
- **`refuse()`**: makes the mocked config gate throw a "Refusing to boot: invalid values — NODE_PORT…" error.
- **`ORIGINAL_EXIT_CODE`**: the exit code captured at load and restored in `afterEach`, so tests can assert on `process.exitCode` without leaking it.
- **`beforeEach` / `afterEach`**: the loader resolves by default. After each case, `recordJobOutcome` is cleared and `assertProcessConfig` is reset.
- **Test groups**:
  - *Invalid environment*: the body never runs, the reason is logged, and the exit code is 1. Cleanup still runs, no job outcome is recorded, and a failing cleanup does not reject.
  - *Development doubles*: they load before the config gate, in the order doubles → gate → main. If they fail to load, the run is refused: the gate and the body are skipped, the exit code is 1, cleanup still runs, and no outcome is recorded.
  - *Core behaviour*:
    - Order is body, then cleanup, and the exit code is untouched on success.
    - A body throw sets the exit code to 1 and logs the reason via `logger.error`.
    - Cleanup runs even when the body throws.
    - `runScript` never rejects.
    - A cleanup failure after a successful body is logged as a `warn` and does not change the exit code.
    - If both fail, the verdict stays failure: the body's error goes to `error` and cleanup's to `warn`.
    - A non-Error throw is logged as a string with `stack: undefined`.
  - *Job-health recording*: `recordJobOutcome(name, { failed: false })` on success and `{ failed: true, error }` on failure. Nothing is recorded when no name is given.
  - *Invalid environment with failing cleanup*: the cleanup failure is logged as a warning rather than swallowed.

## Relationships
- Tests `runScript` from `scripts/run-script.ts` (the only real code exercised).
- Mocks `src/app/config.ts` (`assertProcessConfig`). The real gate is covered by other test files; here only how `runScript` reacts to its verdict is tested.
- Mocks `src/app/development-doubles.ts` (`loadDevelopmentDoubles`). What the loader does is covered elsewhere; here only when it runs.
- Mocks `src/infrastructure/adapters/logger.ts` to assert on `error` and `warn` payloads (`{ error, stack }`).
- Mocks `src/infrastructure/persistence/lease.ts` (`recordJobOutcome`) to verify job-health recording.

## Notes
- Calls take the form `runScript(name | undefined, main, cleanup)`. The name is the crontab job name. `undefined` marks a one-off script, which records no outcome.
- On an invalid environment or a failed doubles load, no outcome is recorded. The job never ran, and recording one needs the database.
- Cleanup failures are always demoted to `warn` and never override the run's verdict.
- The non-Error rejection test carries an ESLint disable comment because the bare-string rejection is the case under test.
