---
source: tests/unit/scripts/pairing/paired-frontend-path.test.ts
generated_at: 2026-12-19T12:50:14.940363+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/pairing/paired-frontend-path.test.ts

## Purpose
Unit tests for `resolveFrontendPath` in `scripts/pairing/paired-frontend-path.ts`, which decides which frontend checkout every pairing script targets. The tests pin the resolution order (shell, then `.env`, then the sibling default). They also cover the cases most likely to regress. `npm run` never loads `.env`, so the resolver has to read it itself. Copies of `.env-example` declare an empty `FRONTEND_PATH =`. The file's header says it mirrors a `paired-backend-path.spec.ts` in the paired frontend repository.

## Key elements
- `workingDirectory`: a per-case temp directory created in `beforeEach` with `mkdtempSync` and deleted in `afterEach`. This keeps the checkout's real `.env` out of the tests.
- `writeEnvironmentFile(contents)`: writes `.env` in the temp directory.
- `sibling()`: returns `path.resolve(workingDirectory, DEFAULT_FRONTEND_PATH)`, the expected fallback.
- Setup: mocks `process.cwd()` to return the temp directory and clears `FRONTEND_PATH` through `setProcessEnvironment`. Teardown calls `jest.restoreAllMocks()`.
- Cases under `describe('resolveFrontendPath')`:
  - With no shell value and no `.env`, it falls back to the sibling path.
  - It reads `FRONTEND_PATH` from `.env`.
  - A shell value wins over `.env`.
  - A whitespace-only shell value counts as unset, so `.env` is used.
  - An empty `FRONTEND_PATH=` in `.env` counts as unset. The result is the sibling path, not the working directory.
  - A relative value resolves against the working directory.
  - Calling the resolver does not merge `.env` into `process.env`. Neither `PAIRED_PATH_PROBE` nor `FRONTEND_PATH` leaks.

## Relationships
- Tests `resolveFrontendPath` and `DEFAULT_FRONTEND_PATH` from `scripts/pairing/paired-frontend-path.ts`, imported by relative path.
- Uses `setProcessEnvironment` from `tests/support/environment.ts`, imported through the `@tests/environment` alias, to set or unset `FRONTEND_PATH`.
- `scripts/contracts/asyncapi-section-fragments.ts` is a graph neighbor, but this file makes no visible use of it.

## Notes
- The tests rely on mocking `process.cwd()`. The resolver must read the working directory through `process.cwd()` for the isolation to work.
- Tests use Jest globals (`describe`, `it`, `jest`, `beforeEach`, `afterEach`) without importing them.
