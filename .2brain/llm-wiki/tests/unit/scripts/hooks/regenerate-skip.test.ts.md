---
source: tests/unit/scripts/hooks/regenerate-skip.test.ts
source_sha256: e381fd04c38c7ce0ebb80e6fab69481670860cb72fd5ef74177a18ac0bae6963
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T12:49:13.360054+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/hooks/regenerate-skip.test.ts

## Purpose
A unit test that checks the skip behavior of `scripts/regenerate-artifacts.ts --check` when `SKIP_REGENERATE_CHECK=1` is set. The pre-commit hook uses this setting to avoid rebuilding artifacts it has just rebuilt.

## Key elements
- `root`: the repo root, resolved four directories up from `__dirname`. It is used as the `cwd` for the spawned process.
- `describe('regenerate --check with SKIP_REGENERATE_CHECK=1')`: contains a single test, `exits 0 at once and says it skipped`.
  - It runs `npx tsx scripts/regenerate-artifacts.ts --check` through `spawnSync`. The child gets the parent's environment plus `SKIP_REGENERATE_CHECK=1`, and its output is decoded as UTF-8.
  - It asserts that the exit status is `0`.
  - It asserts that stdout contains `--check skipped`.
  - It asserts that stdout does not contain `1/`. This looks like a guard against step-progress output, so no regeneration steps ran. The file does not say what `1/` stands for.

## Relationships
The graph lists no neighbors. The file has no imports from the repo. It imports only `node:child_process` and `node:path`.

## Notes
- This is a black-box test. It launches a real `npx tsx` process, so it needs `npx` and `tsx` available and is slower than an in-process unit test.
- `describe` and `it` are used without imports, so they come from the test runner's globals.
