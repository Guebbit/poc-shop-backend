---
source: tests/unit/scripts/git-base.test.ts
source_sha256: c50bf11e46888eea067db6168e9c7fb4c038cc655344524e0ea7a05d26b086de
context_sha256: 5ea9110e36fff0b67b9b17289035370786d22ee6cc918ca30f943ab158b23412
generated_at: 2026-12-14T16:45:36.029371+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/git-base.test.ts

## Purpose
Unit tests for `mergeBase` and `gitEnvironment` from `scripts/git-base.ts`. `mergeBase` is the shared ref resolver that `check-asyncapi-breaking.ts` and `scripts/mutation/run-diff.ts` both diff against. Its resolver function is injected, so no test touches real git.

## Key elements
- **`describe('mergeBase')`**: four cases using a `jest.fn` resolver:
  - A requested base that resolves directly is returned, and the resolver is called once.
  - When the default `origin/main` fails, it falls back to `origin/HEAD`. The resolver is called with `origin/main` first, then `origin/HEAD`.
  - When neither resolves, it returns `undefined` and logs a message containing the script name (`console.log` is spied on).
  - An explicit base such as `HEAD~3` that fails to resolve calls `process.exit(2)` and does not try `origin/HEAD`. `process.exit` is mocked to throw, so execution stops there as it would in reality. `console.error` is silenced.
- **`describe('gitEnvironment')`**:
  - The `SANDBOX` list holds git variables that must never reach a nested call: `GIT_DIR`, `GIT_WORK_TREE`, `GIT_INDEX_FILE`, `GIT_COMMON_DIR`, `GIT_PREFIX`, author and committer identity variables, and the `GIT_CONFIG_*` injection variables. The test sets each one, then asserts none appear in the result.
  - Any other `GIT_*` variable (e.g. `GIT_EXEC_PATH`) is also dropped, while unrelated variables (`KEEP_ME`) are kept.

## Relationships
- Imports `mergeBase` and `gitEnvironment` from `scripts/git-base.ts`, the code under test.
- Imports `setProcessEnvironment` from `@tests/environment` (the `tests/support/environment.ts` helper) to seed the process environment for the `gitEnvironment` tests.

## Notes
- The spies on `process.exit`, `console.log` and `console.error` are restored manually with `mockRestore()` at the end of each test. If an assertion fails first, the restore is skipped.
- `SANDBOX` is described as the "documented minimum". The second `gitEnvironment` test shows the filter covers all `GIT_*` names, not only that list.
