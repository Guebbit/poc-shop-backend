---
source: tests/unit/infrastructure/runtime/config.test.ts
source_sha256: dbd33f9de9529bf9924a0d07a848547c3529e4c6160b0c303d56aba94e253267
context_sha256: 4160c187c023a2688fe7ce5716a95630f58bfcc604a1f5d352f4b77e7253ba77
generated_at: 2026-12-14T16:29:44.174494+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/runtime/config.test.ts

## Purpose
Unit tests for `src/infrastructure/runtime/config.ts`, the module that reads the process's environment into typed config slices and defines what counts as a "not a deployment" environment. The central concern is that an unset or misspelt `NODE_ENV` must never silently leave safety switches off, and that malformed values (ports, log settings) fail loudly rather than producing broken config.

## Key elements
- **`withoutEnvironmentInThisFile([...])`** — called at the top to clear `NODE_ENV`, `NODE_PORT`, `NODE_HOST`, `NODE_DB_URI`, `NODE_MONGODB_PORT`, `NODE_LOG_LEVEL`, and `NODE_LOG_PERSONAL_FIELDS` so each test starts from defaults.
- **`isRelaxedEnvironment` tests** — only exactly `development` and `test` are relaxed. `production`, `staging`, `Production`, `dev`, `' development'`, `'test '` and an unset `NODE_ENV` are all strict.
- **`isTestEnvironment` / `nodeEnvironment` tests** — true only for exactly `test`. `nodeEnvironment()` returns `'test'` when set to it.
- **Server slice (`serverConfig`)**
  - `NODE_PORT` defaults to `3000` and an override such as `8081` is parsed to a number.
  - `0`, `70000`, `abc` and `3000x` throw an error mentioning `NODE_PORT`.
  - `NODE_HOST` is not set by default, which binds every interface.
- **Database slice (`databaseConfig`)**
  - Defaults are host `127.0.0.1`, port `27017` and name `boilerplate-node-backend`.
  - A blank `NODE_DB_URI` is read as unset (the comment says this is how `npm run host` reaches a container).
  - A non-numeric `NODE_MONGODB_PORT` throws an error mentioning `NODE_MONGODB_PORT`.
- **Logging slice (`loggingConfig`)**
  - `NODE_LOG_PERSONAL_FIELDS` defaults to `'hash'`, and an invalid mode such as `sha256` throws.
  - `NODE_LOG_LEVEL` is read case-insensitively (`DEBUG` becomes `debug`), and an unknown level such as `loud` throws.

## Relationships
- Imports `databaseConfig`, `isRelaxedEnvironment`, `isTestEnvironment`, `loggingConfig`, `nodeEnvironment` and `serverConfig` from `src/infrastructure/runtime/config.ts` (via the `@infrastructure/runtime/config` alias). That module is the code under test.
- Imports `withoutEnvironmentInThisFile` and `setEnvironment` from the test support module (via the `@tests/environment` alias). The neighbor listed in the graph is `tests/support/environment.ts`. They are used to isolate and set environment variables per test.

## Notes
- The config functions are called fresh in each test and read the environment at call time. The tests set `process` environment values through `setEnvironment` and then call the accessor again.
- Strictness is by design. The `isRelaxedEnvironment` cases cover near-miss values (case, whitespace, abbreviations) to guard against silent misconfiguration.
