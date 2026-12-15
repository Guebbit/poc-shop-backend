---
source: tests/unit/scripts/testing/jest-config.test.ts
source_sha256: 1b5886964c7380220c6ba79719531ce9f91218e7bc0fc4bd1170e63a3ef046e2
context_sha256: 26d242ebb96ac0d0c3e83d5e4626c63ad8d6bc801da74dbdcd4457c04ba0d11f
generated_at: 2026-12-14T16:51:24.450285+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/testing/jest-config.test.ts

## Purpose
Unit tests verifying that the repo's jest configs set `workerIdleMemoryLimit` only when more than one worker runs. Jest runs a single-worker run in band only while that limit is undefined, so the limit has to follow the worker count.

## Key elements
- `WorkerSettings` (interface): the slice of a jest config the tests read, with `maxWorkers: number` and optional `workerIdleMemoryLimit?: string`, such as `"512MB"`.
- `loadWith(file, workers)`: sets `JEST_WORKERS` through `setProcessEnvironment`. It then loads the config inside `jest.isolateModules` so the config's top-level code re-runs against that environment. It returns the config's worker settings and throws `Error` if the config did not load.
- Test cases in `describe('jest.config.js worker recycle limit')`:
  - With `JEST_WORKERS=3`, `jest.config.js` has a `workerIdleMemoryLimit` ending in `MB`.
  - With `JEST_WORKERS=1`, `jest.config.js` has no limit, so jest can pick in band itself.
  - With `JEST_WORKERS=3`, `jest.config.mutation.js` has `maxWorkers` of 1 and no limit. It narrows the pool to one after spreading the base config.

## Relationships
- Imports `setProcessEnvironment` from `@tests/environment`, which appears to resolve to `tests/support/environment.ts`. The test uses it to set `JEST_WORKERS`. A code comment says the harness restores the environment after each case, so nothing leaks into the next file.

## Notes
- The jest configs under test are loaded by relative path (`../../../../${file}`) rather than imported.
- The configs are plain CommonJS with no types, so the test loads them with `require` and casts the result to `WorkerSettings`. An eslint-disable comment covers the `no-require-imports` rule.
- `jest.isolateModules` is required because the config reads `JEST_WORKERS` at require time. A cached module would ignore the new value.
