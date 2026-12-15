---
source: tests/unit/scripts/docs/repo-references.test.ts
source_sha256: 8c22d648753daa313ae7f589cd2b30434f8e3aab921c0854da77b293889475f9
context_sha256: 603bd9f54bc55b99bb75964910232fd016336b1d0142619e604e295ed4213c81
generated_at: 2026-12-14T16:43:49.662718+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docs/repo-references.test.ts

## Purpose
Unit tests for `scripts/docs/repo-references.ts`, the module that builds the tracked-file set against which documentation references (citations) are resolved. The tests cover git-environment sanitising, what counts as a resolvable tracked target, and the allowlist of paths a clean checkout may lack. The `docs/…` strings in the file are checker inputs, not real citations (see the `citation-fixture` header comment).

## Key elements
- **`gitEnvironment` tests**: set `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE` to simulate a pre-commit hook, then assert they are stripped from the returned environment. A second test asserts other variables (e.g. `PATH`) are left unchanged.
- **`trackedTargets` tests**: each test builds a scratch git repo in an OS temp dir (`mkdtemp`, `git init`, create two fixture files inside it, `git add .`). One fixture is a source file and the other is a `.2brain` wiki mirror page for a different, absent source file. The temp dir is removed in `afterEach`. Cases:
  - a tracked source file resolves;
  - a `.2brain` mirror page does not vouch for the source file it mirrors when that file is missing;
  - a file deleted from the working tree but not yet staged no longer resolves.
- **`allowed` tests**: cover a path under an allowlisted prefix (`tmp/reports/...`) and the directory itself; a directory on the way to an allowlisted prefix (a `docs/` subdirectory); a generated file, accepted by its bare filename; and refusal of paths that are neither allowlisted nor on the way to one.
- **`run`**: a `promisify(execFile)` wrapper used to call `git` without blocking the event loop.

## Relationships
- Imports `allowed`, `gitEnvironment`, `resolves` and `trackedTargets` from `scripts/docs/repo-references.ts`, which is the code under test.
- Imports `setProcessEnvironment` from `tests/support/environment.ts` (via the `@tests/environment` alias) to set the `GIT_*` variables.
- `scripts/git-base.ts` is not imported by this test file.

## Notes
- The scratch repo's git calls pass `env: gitEnvironment()`, so the tests behave correctly even when run from inside a git hook.
- `ls-files` lists the index, so files are staged but never committed.
- `trackedTargets(root)` is called with the scratch repo root and its `.targets` is passed to `resolves`.
- The tests do not restore the `GIT_*` variables themselves. Any cleanup would have to come from `setProcessEnvironment` or global test setup, which this file doesn't show.
