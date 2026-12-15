---
source: tests/unit/scenarios/live-guards.test.ts
source_sha256: a6eef7b52f79bb5951146554bcf099c9749c9daeaf32786791f1dc026786406c
context_sha256: 0655d2002b01f19223f02ce27f42cbc919fe57db34aeddab1d0039a6527e0593
generated_at: 2026-12-14T16:35:04.059221+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/live-guards.test.ts

## Purpose
Unit tests for `assertLiveEntryAllowed`, the guard that protects the "live entry". Per the file's header comment, the live entry mounts an unauthenticated control surface over real services, so each of three conditions (`NODE_ENV`, `NODE_E2E_RUN`, `NODE_HOST`) must be able to block startup on its own.

## Key elements
- `ALLOWED`: baseline environment for a permitted start (`NODE_ENV: 'development'`, `NODE_E2E_RUN: '1'`, `NODE_HOST: '127.0.0.1'`). Each refusal case overrides exactly one of these.
- Allowed-start test: for hosts `127.0.0.1`, `::1` and `localhost`, `assertLiveEntryAllowed()` does not throw.
- Refusal tests (`it.each`): each case throws an error containing the name of the offending variable.
  - `NODE_ENV=production` → `NODE_ENV`
  - `NODE_ENV` unset → `NODE_ENV`
  - `NODE_E2E_RUN` unset → `NODE_E2E_RUN`
  - `NODE_HOST=0.0.0.0` → `NODE_HOST`
  - `NODE_HOST` unset → `NODE_HOST`
- "Names every refusal at once": with all three conditions violated, the thrown message matches `/NODE_ENV.*NODE_E2E_RUN.*NODE_HOST/`, so all failures are reported together and in that order.

## Relationships
- `scenarios/support/live-guards.ts`: the module under test, which supplies `assertLiveEntryAllowed` (imported via the `@scenarios` alias).
- `tests/support/environment.ts`: supplies `setEnvironment`, which each test calls to set the environment before invoking the guard (imported via the `@tests` alias as `@tests/environment`). Passing `undefined` for a key is how the tests represent an unset variable.

## Notes
- Each test sets the full environment itself, so cases don't depend on each other. Any reset or restore of the environment is not visible in this file.
- Only `127.0.0.1`, `::1` and `localhost` are tested as allowed hosts. `0.0.0.0` and a missing host are the tested refusals.
