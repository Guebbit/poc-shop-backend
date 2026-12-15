---
source: tests/unit/scenarios/ephemeral-mongo.test.ts
source_sha256: a936d0a9bccd801687f5a40b1028969baf012c72e976a5fe1e1af73b77f406ab
context_sha256: 3e3a4b2fed3dbba6ecd47c6ebacf5beecf4454f186f4cdc98ad1dedde82c5021
generated_at: 2026-12-14T16:34:58.236746+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/ephemeral-mongo.test.ts

## Purpose
Unit tests for `startEphemeralMongo`, the resolver that decides how the test suite obtains a MongoDB. An external URI wins outright. Otherwise a pre-installed binary check runs, then control passes to the caller's `startInProcess`. The in-process starter is mocked with `jest.fn()`, so no real `mongodb-memory-server` boots here. Real boots are covered by integration suites such as `tests/integration/app-health.test.ts`.

## Key elements
- `startInProcess`: a `jest.fn` stub that resolves to `{ uri: 'mongodb://127.0.0.1:1/ephemeral', stop }`. It is cleared in `afterEach`.
- `CLEARED_ENV_KEYS`: `MONGOMS_SYSTEM_BINARY_VERSION_CHECK` and `MONGOMS_MD5_CHECK`. A `beforeEach` unsets both through `setProcessEnvironment`.
- Test cases in `describe('startEphemeralMongo')`:
  - With `NODE_TEST_MONGO_URI` set, the returned `uri` is that value and `startInProcess` is never called.
  - On the external path, `stop()` resolves to `undefined`.
  - With `MONGOMS_SYSTEM_BINARY` pointing to a real temp file, the test expects `MONGOMS_SYSTEM_BINARY_VERSION_CHECK` and `MONGOMS_MD5_CHECK` to be `'false'` and `startInProcess` to be called once. The temp dir is removed in a `finally` block.
  - With `MONGOMS_SYSTEM_BINARY` pointing to a non-existent path, both skip-download vars stay `undefined`.
  - A given `dbPath` is passed through to `startInProcess`.

## Relationships
- `@scenarios/support/ephemeral-mongo` (`scenarios/support/ephemeral-mongo.ts`): provides `startEphemeralMongo` (the unit under test) and the `EphemeralMongo` type.
- `@tests/environment` (`tests/support/environment.ts`): provides `setProcessEnvironment`, used to set or unset `NODE_TEST_MONGO_URI`, `MONGOMS_SYSTEM_BINARY` and the derived vars.

## Notes
- The derived vars are cleared before every case rather than captured and restored. `globalSetup` runs the same binary logic to boot the shared real Mongo in the parent process. If `MONGOMS_SYSTEM_BINARY` names a real binary, the two vars are already `'false'` when this file loads, and capturing them as "original" would corrupt later cases.
- The `beforeEach` reset keeps each case independent. A mutation run's `enableFindRelatedTests` can run a single case alone, with no earlier `afterEach` having cleaned up.
- Some cases set `NODE_TEST_MONGO_URI` or `MONGOMS_SYSTEM_BINARY` explicitly to `undefined` so the developer's or CI's environment can't affect the branch under test.
