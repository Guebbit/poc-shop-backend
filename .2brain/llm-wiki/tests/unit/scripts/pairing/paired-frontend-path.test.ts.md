---
source: tests/unit/scripts/pairing/paired-frontend-path.test.ts
generated_at: 2026-12-15T06:46:52.460294+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/pairing/paired-frontend-path.test.ts

## Purpose
Unit tests for `resolveFrontendPath` in `scripts/pairing/paired-frontend-path.ts`, which decides which frontend checkout the pairing scripts target. The tests pin down the resolution order: shell `FRONTEND_PATH`, then `.env`, then the sibling default. The header comment says it mirrors a `paired-backend-path.spec.ts` in the paired frontend repo's `tests/unit/scripts/pairing/` directory.

## Key elements
- `workingDirectory` — a per-case temp directory created in `beforeEach` with `mkdtempSync`. It is removed in `afterEach`.
- `writeEnvironmentFile(contents)` — writes the temp directory's `.env`.
- `sibling()` — the expected default: `DEFAULT_FRONTEND_PATH` resolved against the temp directory.
- `beforeEach` / `afterEach` — mock `process.cwd` to return the temp directory and clear `FRONTEND_PATH` through `setProcessEnvironment`. Teardown calls `jest.restoreAllMocks()`.
- `describe('resolveFrontendPath')` cases:
  - With no shell value and no `.env`, the result is the sibling default.
  - `FRONTEND_PATH` is read from `.env`, because `npm run` never loads that file.
  - A shell value wins over `.env`.
  - A blank shell value (`'   '`) counts as unset, so `.env` is used.
  - An empty `FRONTEND_PATH=` in `.env`, as copied from `.env-example`, counts as unset. The result is the sibling default and not the working directory.
  - A relative `.env` value resolves against the working directory.
  - Reading `.env` does not merge anything into `process.env`. A probe key and `FRONTEND_PATH` both stay undefined.

## Relationships
- `scripts/pairing/paired-frontend-path.ts` — the module under test. It supplies `resolveFrontendPath` and `DEFAULT_FRONTEND_PATH`.
- `tests/support/environment.ts` — supplies `setProcessEnvironment`, imported through the `@tests/environment` alias. The tests use it to set or unset `FRONTEND_PATH`.
- `scripts/contracts/asyncapi-section-fragments.ts` — this file does not import it or use it in any visible way.

## Notes
- Each case runs in a temp directory with a mocked `process.cwd`, so the checkout's own `.env` cannot affect the results.
- The module under test is imported by relative path. `setProcessEnvironment` comes from the `@tests/environment` alias.
