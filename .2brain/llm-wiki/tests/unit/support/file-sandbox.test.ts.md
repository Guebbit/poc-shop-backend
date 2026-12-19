---
source: tests/unit/support/file-sandbox.test.ts
source_sha256: 686b88960c9dcd4e86547066c65ef3a6c6004d0a6e07db220f4bcac5d4dd7ef1
context_sha256: d33d19e1c2c3d301a2b891b3c33a52bb71c9936be7becc7f7aa455a0bff9c397
generated_at: 2026-12-19T12:51:48.401779+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/file-sandbox.test.ts

## Purpose
Unit tests for the file sandbox in `tests/support/file-sandbox.ts`. The sandbox keeps a test run from writing onto the developer's machine. The tests check both halves of that job: writes are redirected into a per-test-file sandbox, and any file left behind is found and attributed to the test that wrote it. They use real directories under a temp root, not a mocked `fs`.

## Key elements
- **`TEST_PATH`**: a test file path as jest would report it, inside the repository, used as the input throughout.
- **`root`, `touch()`**: `root` is a fresh temp sandbox root created per test. `touch()` writes a file after creating its parent directories.
- **`beforeEach` / `afterEach`**: create the temp root and set `FILE_SANDBOX_ROOT_VARIABLE` to it via `setEnvironment`. They remove the root afterwards.
- **`sandboxDirectory` tests**: the directory is named after the repo-relative test path with separators flattened, so the nested test path becomes a single directory name under the root.
- **`applyFileSandbox` tests**:
  - It points `NODE_PUBLIC_PATH`, `NODE_QUARANTINE_PATH` and `NODE_UPLOAD_STAGING_PATH` into the test file's own sandbox (`public`, `quarantine`, `uploads`).
  - It throws if the sandbox root variable is unset.
  - It throws ("no test path") if jest gives no test path.
- **`emptyFileSandbox` tests**:
  - It deletes files written in all three directories.
  - If a setting points outside the sandbox root, it rejects with "NODE_PUBLIC_PATH is outside" and deletes nothing.
- **`leftoverFiles` tests**:
  - Returns `[]` for a missing root.
  - Ignores empty directories.
  - Groups nested files by sandbox, sorted by name, with paths relative to the sandbox.
- **`describeLeftovers` test**: the message names each offending test file by its path, followed by its indented leftover files.

## Relationships
- Tests `applyFileSandbox`, `emptyFileSandbox`, `leftoverFiles`, `describeLeftovers`, `sandboxDirectory` and `FILE_SANDBOX_ROOT_VARIABLE`, all imported from `tests/support/file-sandbox.ts` (via the `@tests/file-sandbox` alias).
- Uses `setEnvironment` from `tests/support/environment.ts` to set the sandbox root and the path settings.
- Reads the redirected paths back with `currentEnvironment()` from `src/infrastructure/config/store.ts`. This confirms that the sandbox changes the config the application reads.

## Notes
- The "outside the root" test creates its own temp directory and removes it at the end of the test. A failing assertion before that cleanup would leave the directory behind.
- `leftoverFiles` expectations use `path.join`, so they are platform-neutral. The `describeLeftovers` test uses hard-coded `/` paths.
