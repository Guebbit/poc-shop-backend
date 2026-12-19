---
source: tests/support/environment.ts
source_sha256: 4b53730b6206ac7f92b24f2fef2135e75448a8ddbb67e30b4deac517765a6a6f
context_sha256: 457beac76a57a3433548f9d64394c44775e467b24beb644faf2e211369ff17a6
generated_at: 2026-12-19T12:40:15.860089+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/environment.ts

## Purpose
Test helpers for changing configuration in Jest tests. They write to the config store's override layer instead of `process.env`. The store reads the process environment only once, so only an override changes what the code under test sees. Overrides pass through the store's real parser. The file also has helpers for the few subjects that read the real `process.env` directly.

## Key elements
- `withEnvironmentOverrides(overrides, body)`: sets the overrides, runs the async `body`, returns its resolved value, and restores the overrides in a `finally`, whether `body` resolved, rejected or threw. `undefined` unsets a variable. `body` is the place for `jest.resetModules()` plus a fresh `import()`, for modules that capture their config at import time, such as a limiter's budget.
- `withoutEnvironmentInThisFile(keys)`: registers a `beforeEach` that unsets `keys` for every case in the file. It is for deployments that configured nothing, and for suites that drive those variables case by case.
- `setEnvironment(overrides)`: overrides variables for the rest of the current case, with no wrapping body. A reset step (`setup-environment-reset.ts`, per the doc comments) drops them afterwards.
- `resetEnvironment()`: drops every override made so far in the case, so variables go back to the worker's starting values. Use it to undo overrides mid-case. Nothing is needed at the end of a case.
- `setProcessEnvironment(overrides)`: writes the real `process.env`, for subjects that read it directly, such as scripts under `scripts/` or mongodb-memory-server. The first original value of each touched variable is recorded.
- `restoreProcessEnvironment()`: restores the recorded originals. It removes variables that did not exist before and clears the record. The doc comments say `setup-environment-reset.ts` calls it after each case.
- `unset(keys)` (private): builds an override map with every key set to `undefined`.

## Relationships
- Imports `resetEnvironmentOverrides`, `overrideEnvironment` and the `EnvironmentOverrides` type from `src/infrastructure/config/store.ts`. All the override-based helpers delegate to these.
- The account and account-tasks contract and integration tests listed as neighbors consume these helpers. They include the auth, cookie, email-change, export, idle-timeout, jobs, jwt, reauth, two-factor and openings suites.

## Notes
- Don't use `setProcessEnvironment` for anything read through the config store, because the store never sees it. In the other direction, overrides don't reach code that reads `process.env` directly.
- Unsetting through an override is deliberate. Deleting from `process.env` would not work, because the store has already read it, and the worker may have been given a value by a setup file (`setup-environment.ts`, per the doc comments).
- An unset variable and an empty one behave differently for whatever reads them next, which is why `restoreProcessEnvironment` removes variables rather than blanking them.
- `withoutEnvironmentInThisFile` must be called at file or `describe` scope, since it registers a hook.
- The per-case reset and the worker-wide defaults come from `setup-environment-reset.ts` and `setup-environment.ts`. Both are mentioned only in the doc comments, not imported here.
