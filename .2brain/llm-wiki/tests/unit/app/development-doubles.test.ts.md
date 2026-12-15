---
source: tests/unit/app/development-doubles.test.ts
source_sha256: 0a9bec8660e7a4fc39dca3e7d8c29f36e115e60ac050fe6439c02281b0ed103e
context_sha256: 3d04b20a6331c61d3585dfa57455fdce8c629b01892d644012848a9c122adb5c
generated_at: 2026-12-14T16:08:34.188846+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/development-doubles.test.ts

## Purpose
Unit tests for `loadDevelopmentDoubles`, the single runtime path from `src/` into `scenarios/`. They cover its three branches (not development, development without `scenarios/`, development with the file) and check that the loader's hard-coded path still points at a real file.

## Key elements
- **`mockLoaded`**: a `jest.fn()` that counts imports of the doubles file.
- **`jest.mock('../../../scenarios/support/development-doubles', ...)`**: replaces the real doubles module with an empty object and calls `mockLoaded()` when the module is imported. The real module writes `process.env` and the registries, so it is mocked out.
- **`emptyDirectory`**: a temp dir created for the "no scenarios/" case and removed in `afterEach`.
- **`beforeEach` / `afterEach`**: clear `mockLoaded`, restore spies, and delete the temp dir.
- **Tests** (in `describe('loadDevelopmentDoubles')`):
  - With `NODE_ENV=production`, it resolves to `undefined` and does not import the doubles.
  - With `NODE_ENV=development`, it imports the doubles exactly once.
  - With `NODE_ENV=development` and `process.cwd()` spied to an empty temp dir, it rejects with an error matching `NODE_ENV=development.*no \`scenarios/\`.*NODE_ENV=production`.
  - `DEVELOPMENT_DOUBLES_PATH` joined to `process.cwd()` must exist on disk. This catches a renamed doubles file whose loader path was not updated.

## Relationships
- **`src/app/development-doubles.ts`**: the unit under test. The tests import `loadDevelopmentDoubles` and `DEVELOPMENT_DOUBLES_PATH` from it through the `@app` alias.
- **`tests/support/environment.ts`**: provides `setEnvironment`, which the tests use to set `NODE_ENV` (imported as `@tests/environment`).

## Notes
- The `jest.mock` factory runs when the loader imports the file, not at hoist time, so `mockLoaded` already exists by then.
- The loader imports `<cwd>/scenarios/support/development-doubles.ts`. Under jest, cwd is the repo root, so the mock path matches.
- The "no scenarios/" case works by mocking `process.cwd()` rather than touching the real tree.
- The last test is the only guard that no static check can provide: it keeps the loader's literal path tied to an existing file.
