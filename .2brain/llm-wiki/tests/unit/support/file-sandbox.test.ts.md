---
source: tests/unit/support/file-sandbox.test.ts
generated_at: 2026-12-14T16:53:02.707602+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/file-sandbox.test.ts

## Purpose
Unit tests for the file sandbox helper in `tests/support/file-sandbox.ts`. The sandbox keeps test runs from writing to the developer's machine, so the tests check both halves: file-writing settings are redirected into a per-test-file sandbox, and any file left behind is detected and attributed to the test file that wrote it. The tests use real temp directories rather than a mocked `fs`.

## Key elements
- `TEST_PATH`: a fake jest test path inside the repo, used as input to the sandbox functions.
- `touch(file)`: test helper that creates the parent directory and writes a one-byte file.
- `beforeEach` / `afterEach`: create a fresh `mkdtemp` root under the OS temp dir, set it as `FILE_SANDBOX_ROOT_VARIABLE` through `setEnvironment`, and remove it afterwards.
- `sandboxDirectory` tests: the directory is named after the repo-relative test path with separators flattened (for example, a path under `tests/integration/` becomes a name starting `tests__integration__`).
- `applyFileSandbox` tests:
  - `NODE_PUBLIC_PATH`, `NODE_QUARANTINE_PATH` and `NODE_UPLOAD_STAGING_PATH` are pointed into the test file's sandbox (`public`, `quarantine`, `uploads`).
  - It throws if the root variable is unset.
  - It throws ("no test path") if jest gives no path.
- `emptyFileSandbox` tests:
  - It deletes files written in all three directories.
  - It rejects with `NODE_PUBLIC_PATH is outside` when a setting points outside the sandbox root, and deletes nothing there.
- `leftoverFiles` tests:
  - It returns `[]` for a missing root.
  - It ignores empty directories.
  - It groups nested files by sandbox, sorted by name, with paths relative to the sandbox.
- `describeLeftovers` test: the message shows the original test path (slashes restored from the flattened sandbox name) followed by its indented files.

## Relationships
- `tests/support/file-sandbox.ts`: the module under test (`FILE_SANDBOX_ROOT_VARIABLE`, `applyFileSandbox`, `describeLeftovers`, `emptyFileSandbox`, `leftoverFiles`, `sandboxDirectory`), imported via the `@tests/file-sandbox` alias.
- `tests/support/environment.ts`: `setEnvironment` sets the sandbox root and the `NODE_PUBLIC_PATH` input.
- `src/infrastructure/config/store.ts`: `currentEnvironment()` is read to check which paths `applyFileSandbox` wrote.

## Notes
- The tests fail loudly instead of falling back to real directories: a missing root, a missing test path, or an out-of-root setting each throws.
- The out-of-root test creates its own temp directory and removes it at the end of the test, not in `afterEach`.
