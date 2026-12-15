---
source: tests/unit/scripts/pairing/paired-frontend-path.test.ts
generated_at: 2026-12-14T16:48:33.795210+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/pairing/paired-frontend-path.test.ts

## Purpose
Jest unit tests for `resolveFrontendPath` in `scripts/pairing/paired-frontend-path.ts`, which decides which frontend checkout the pairing scripts target. The tests pin the resolution order: shell `FRONTEND_PATH`, then `.env`, then the sibling default. They also guard two edge cases. `npm run` never loads `.env`, so the resolver reads it itself. Copies of `.env-example` declare an empty `FRONTEND_PATH =`, which must count as unset.

## Key elements
- `workingDirectory` — a per-case temp dir from `mkdtempSync`. `process.cwd` is mocked to return it, so the checkout's real `.env` never leaks in.
- `writeEnvironmentFile(contents)` — writes `.env` in the temp dir.
- `sibling()` — the expected default: `DEFAULT_FRONTEND_PATH` resolved against the temp dir.
- `beforeEach` / `afterEach` — create the temp dir, mock `cwd`, and clear `FRONTEND_PATH` via `setProcessEnvironment`. Afterwards they restore mocks and delete the dir.
- `describe('resolveFrontendPath')` cases:
  - No shell value and no `.env` gives the sibling default.
  - `.env` is read when the shell has no value.
  - A shell value wins over `.env`.
  - A whitespace-only shell value is treated as unset, so `.env` is used.
  - An empty `FRONTEND_PATH=` in `.env` gives the sibling default, not the working directory.
  - A relative value resolves against the working directory.
  - `.env` is not merged into `process.env`: neither a probe variable nor `FRONTEND_PATH` appears there.

## Relationships
- `scripts/pairing/paired-frontend-path.ts` — the unit under test. The file imports `resolveFrontendPath` and `DEFAULT_FRONTEND_PATH` from it.
- `tests/support/environment.ts` — supplies `setProcessEnvironment`, imported via the `@tests/environment` alias, to set or unset `FRONTEND_PATH`.
- `scripts/contracts/asyncapi-section-fragments.ts` — no interaction is visible in this file.

## Notes
- The header comment says this file mirrors a `paired-backend-path.spec.ts` in the paired frontend repo.
- The module under test is imported by relative path, while the test helper uses the `@tests/environment` alias.
- Isolation relies on mocking `process.cwd`, so the resolver must read `.env` relative to `process.cwd()`. That is implied by the tests, not shown directly.
