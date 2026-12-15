---
source: tests/unit/scripts/ops/reencrypt.test.ts
source_sha256: 2b24f39144ba6963e317ffd2aa8874b68ba4cead78102c452b7b73188ccd42ee
context_sha256: 3a48294f009f685c1a8ee7420a12bfeec37a473ba3d1978b7ca5efe75112e837
generated_at: 2026-12-14T16:47:55.986338+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/ops/reencrypt.test.ts

## Purpose
Unit tests for `scripts/ops/reencrypt.ts`, exercised through its real entry point in `--dry-run` mode. The per-module walks are stubbed, so the tests cover only what the script does with their reports: the rows it logs and the exit code it sets. What each walk actually finds is tested in the modules' own `reencrypt.test.ts` files.

## Key elements
- `mockWalks`: a module-level array of stub walk functions `(dryRun) => Promise<ReencryptReport>`. Each case sets it before loading the script.
- `jest.mock` of `src/modules`: its `enabledModules` getter maps `mockWalks` to `{ reencrypt }` entries.
- Other mocks:
  - `@infrastructure/runtime/database`: `startJob` and `stopDatabase` resolve to `undefined`.
  - `@infrastructure/adapters/logger`: the logger methods are `jest.fn()`.
  - `@app/config`: `assertProcessConfig` is a no-op.
  - `@app/development-doubles`: `loadDevelopmentDoubles` is a no-op.
- `afterEach`: restores `process.exitCode` and `process.argv` and calls `jest.clearAllMocks()`.
- `runDry()`:
  - Sets argv to `--dry-run`.
  - Imports the script inside `jest.isolateModulesAsync`, so each case gets a fresh module registry.
  - Polls with `setImmediate`, for up to about 200 ticks, until `stopDatabase` has been called. This is the script's last step, and it throws if cleanup is never reached.
  - Returns the entries logged at info level.
- Test cases:
  - All values readable: the entry has `dryRun: true`, `rewritten: 0`, `found` as an array of `{field, label, count}` rows, and `unreadable: []`. `process.exitCode` is left unchanged.
  - Unreadable values: the entry lists `unreadable` as `{field, documentId}` and `process.exitCode` is `1`.

## Relationships
- Tests `scripts/ops/reencrypt.ts` by importing it directly.
- Uses `ReencryptReport` from `src/infrastructure/security/reencrypt.ts` as the stub walk's return type.
- Mocks `src/infrastructure/runtime/database.ts` (`startJob`, `stopDatabase`) and `src/infrastructure/adapters/logger.ts`, and asserts on the logger's `info` calls.
- Mocks `@app/config` (`assertProcessConfig`) and `@app/development-doubles`, so the environment gate and the development doubles are not exercised here.
- Stubs the modules list at `src/modules`, so no real module walks run.

## Notes
- Found counts are logged as rows (`field`, `label`, `count`) rather than as an object keyed by field name. A key containing `secret` would be redacted by the logger, and the test asserts that the field name is never a key of the logged entry.
- The script is run once per case. The fresh module registry is needed because the script runs at import time.
- The `process.exitCode` and `process.argv` values captured at load time are restored after each case, so a failing-exit case does not leak into the Jest process's exit code.
