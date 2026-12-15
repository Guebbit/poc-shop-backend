---
source: tests/unit/scripts/testing/scratch-copy.test.ts
source_sha256: 80bec1dfe9542e00de046e15ab37d343fd7ee22fcfe800230682b8a91096a63c
context_sha256: 78ec98b0d61f2906b4495731f4731e2f7183af2f9babd05b2a07f8c3799a35a6
generated_at: 2026-12-14T16:51:44.126030+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/testing/scratch-copy.test.ts

## Purpose
Unit test for `runIn` from `scripts/testing/scratch-copy.ts`. `runIn` is how the `measure:*` scripts run `git` in a scratch folder. Under a git hook, the outer `GIT_*` variables point at the real repository, so the child process must not inherit them. This test guards that behavior.

## Key elements
- `describe('runIn')` with one test: it hides the outer `GIT_*` variables from the command it runs and keeps the rest.
  - Sets `GIT_INDEX_FILE=/real/index` and `KEEP_ME=1` via `setProcessEnvironment`.
  - Runs `runIn(os.tmpdir(), process.execPath, ['-e', ...])`. The child Node script exits 0 only if `GIT_INDEX_FILE` is undefined and `KEEP_ME === '1'`, otherwise it exits 1.
  - Asserts `runIn` returns `true`, so the child exited 0.

## Relationships
- Imports `runIn` from `scripts/testing/scratch-copy.ts` (the code under test) by relative path.
- Imports `setProcessEnvironment` from `@tests/environment`, which is the `tests/support/environment.ts` helper. The test uses it to set up the process environment before calling `runIn`.

## Notes
- The test uses a real child process (the current Node binary) rather than mocking, and checks the environment from inside the child.
- The working directory is `os.tmpdir()`, not a git repository.
- Only `GIT_INDEX_FILE` is exercised as an example of a `GIT_*` variable.
