---
source: tests/support/environment.ts
source_sha256: 4b53730b6206ac7f92b24f2fef2135e75448a8ddbb67e30b4deac517765a6a6f
context_sha256: 8fda7e94c3766d4f7158441c33fa6a1309d4f045a77ca7c389015e34d08ec719
generated_at: 2026-12-14T16:00:14.370990+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/environment.ts

## Purpose
Test helpers for changing configuration variables in Jest suites. Overrides go through the config store's override layer (not `process.env`), so they pass through the real parser and change what the config store reports even though it reads the process environment only once. A separate pair of helpers writes the real `process.env` for code that reads it directly.

## Key elements
- `withEnvironmentOverrides(overrides, body)`: applies overrides, awaits `body`, returns its resolved value, and restores in a `finally` whether `body` resolved or threw. `undefined` unsets a variable. `body` is also where a test calls `jest.resetModules()` and a fresh `import()`, because things like a limiter's budget are captured at import time.
- `withoutEnvironmentInThisFile(keys)`: registers a `beforeEach` that unsets `keys` as overrides for every case in the file. It is meant for "deployment configured nothing" cases, and for suites that drive these variables case by case.
- `setEnvironment(overrides)`: overrides for the rest of the current case, for tests that vary a setting across several statements.
- `resetEnvironment()`: drops all overrides made so far in the case, so variables go back to the worker's starting values. Only needed for undoing mid-case.
- `setProcessEnvironment(overrides)`: writes the real `process.env` (for scripts under `scripts/` or libraries such as mongodb-memory-server). It records each variable's original value on first touch, and `undefined` removes the variable.
- `restoreProcessEnvironment()`: restores the recorded originals, removing variables that did not exist before, then clears the record.
- `unset(keys)` (internal): builds an override map with every key set to `undefined`.

## Relationships
- Wraps `overrideEnvironment`, `resetEnvironmentOverrides` and the `EnvironmentOverrides` type from `src/infrastructure/config/store.ts`.
- Used by the account module contract and integration tests listed as graph neighbors, such as `auth-hardening`, `cookie-hardening`, `jwt`, `idle-timeout`, `export` and `jobs`.

## Notes
- The comments refer to two setup files, `tests/support/setup-environment.ts` (gives the worker its default values, for example bank transfer for the `shop` scenario) and `setup-environment-reset.ts` (drops overrides and calls `restoreProcessEnvironment` after each case). Neither is imported here.
- End-of-case cleanup is automatic through the reset setup file. Calling `resetEnvironment` at the end of a case is unnecessary.
- `withoutEnvironmentInThisFile` unsets variables as overrides instead of deleting them from `process.env`, because the store has already read the process environment and the worker may have been given a value by the setup file.
- `setProcessEnvironment` does not affect the config store. Use `setEnvironment` or `withEnvironmentOverrides` for anything read through the store.
- A removed variable and an empty one behave differently for whatever reads them, which is why originals are restored exactly.
