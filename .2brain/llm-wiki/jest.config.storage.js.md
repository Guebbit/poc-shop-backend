---
source: jest.config.storage.js
source_sha256: 77bf2dd425fed06361ec1e244c7296c7d98026658f2d6635a86c0bf291ad477d
context_sha256: 8ea95f727d77948c02c8d90cb96666bb2427991c9f00ea2f2fd7d93634df776d
generated_at: 2026-12-14T09:57:37.986995+00:00
model: claude-code:claude-sonnet-5-5
---

# jest.config.storage.js

## Purpose
Jest configuration for the storage test suite, run with `npm run test:storage`. It builds on `jest.config.js` but overrides the settings that are wrong for tests that talk to a Garage (S3-compatible) container, files and a bucket instead of a database.

## Key elements
- **Exported config object** (`module.exports`): the only export.
- **Inherited from base**: `preset`, `moduleNameMapper`, `transform`, `transformIgnorePatterns`, `cacheDirectory` and `testEnvironment` are copied directly from `jest.config.js`.
- **`setupFiles`**: only `tests/support/setup-environment.ts`, which sets plain `??=` env defaults with no imports. The image store's import chain needs the secrets it supplies.
- **`roots` / `testMatch`**: limited to `tests/storage`, matching `**/tests/storage/**/*.test.ts`.
- **`maxWorkers: 1`**: the cases share a single Garage instance and its single-node layout, so they run serially.
- **`testTimeout: 60_000`**: pulling a Garage image and waiting for its layout takes longer than the default. Individual test files set their own timeouts.

## Relationships
- Imports `jest.config.js` via `require` and reuses its settings (see above).
- `jest.config.js` ignores `tests/storage`, so `npm test` does not need a container. This file is the way those tests get run.

## Notes
- It deliberately does not use `tests/support/setup.ts`. That file boots i18n and raises budgets the store never uses.
- There is no `globalSetup`, because the storage suite never touches a database.
- Any base-config option not copied here (only the listed ones are) will not carry over to this suite.
- The header comment says the reasoning is the same as in `jest.config.broker.js`.
