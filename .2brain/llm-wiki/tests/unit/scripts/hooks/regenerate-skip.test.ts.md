---
source: tests/unit/scripts/hooks/regenerate-skip.test.ts
source_sha256: e381fd04c38c7ce0ebb80e6fab69481670860cb72fd5ef74177a18ac0bae6963
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:45:44.054143+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/hooks/regenerate-skip.test.ts

## Purpose
A unit test that checks the `--check` mode of `scripts/regenerate-artifacts.ts` when `SKIP_REGENERATE_CHECK=1` is set. The pre-commit hook uses this variable so it doesn't rebuild artifacts it has just rebuilt. The test confirms the script exits immediately and reports that it skipped.

## Key elements
- `root`: the repo root, resolved four directories up from `__dirname`. It is used as the working directory for the spawned process.
- `describe('regenerate --check with SKIP_REGENERATE_CHECK=1')`: the single test suite.
- Test `'exits 0 at once and says it skipped'`: uses `spawnSync` to run `npx tsx scripts/regenerate-artifacts.ts --check` with `SKIP_REGENERATE_CHECK=1` added to the inherited environment. It asserts:
  - the exit status is `0`;
  - stdout contains `--check skipped`;
  - stdout does not contain `1/`, which suggests no step-progress output was printed.

## Relationships
No graph neighbors. The test imports no project modules and only uses Node built-ins (`node:child_process`, `node:path`).

## Notes
- This is a black-box test. It goes through the real CLI via `npx tsx`, not an imported function.
- Because it shells out to `npx tsx`, it needs `tsx` to be available in the environment.
- `describe`, `it` and `expect` are not imported, so they come from the test runner's globals.
