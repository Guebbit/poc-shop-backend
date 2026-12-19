---
source: tests/unit/support/file-sandbox.test.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:47:57.699478+00:00
=======
generated_at: 2026-12-19T06:39:44.303453+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/file-sandbox.test.ts

## Purpose
<<<<<<< HEAD
Unit tests for the file sandbox in `tests/support/file-sandbox.ts`. The sandbox stops a test run from writing onto the developer's machine. The tests check both halves of that job: writes are redirected into a per-test-file sandbox, and any file left behind is found and attributed to the test that left it. They use real temp directories rather than a mocked `fs`, because what matters is what ends up on disk.

## Key elements
- **`TEST_PATH`**: a sample jest test path inside the repo, built from the integration test directory. It is only a path string used as input, so the file does not need to exist.
- **`touch(file)`**: helper that creates the parent directory, then writes a file.
- **`beforeEach` / `afterEach`**: create a fresh `mkdtemp` root, point `FILE_SANDBOX_ROOT_VARIABLE` at it through `setEnvironment`, and remove the root afterwards.
- **`sandboxDirectory`**: the directory is named after the repo-relative test path with separators flattened, e.g. `tests/integration/foo.test.ts` becomes `tests__integration__foo.test.ts`.
- **`applyFileSandbox`**:
  - Rewrites `NODE_PUBLIC_PATH`, `NODE_QUARANTINE_PATH` and `NODE_UPLOAD_STAGING_PATH` to `public`, `quarantine` and `uploads` inside that test file's sandbox directory.
  - Throws if the sandbox root variable is unset.
  - Throws (`'no test path'`) if jest gives no test path.
- **`emptyFileSandbox`**:
  - Deletes files written in all three directories.
  - Rejects with `'NODE_PUBLIC_PATH is outside'` when a setting points outside the sandbox root, and deletes nothing in that case.
- **`leftoverFiles(root)`**:
  - Returns `[]` for a missing root or for empty directories, since only files count.
  - Otherwise returns `{ sandbox, files }` groups, ordered by name, with paths relative to the sandbox.
- **`describeLeftovers`**: builds a message that names each offending test file by its real path (flattened names are turned back into paths with `/`) and lists its files indented below it.

## Relationships
- **`tests/support/file-sandbox.ts`**: the module under test. It supplies `FILE_SANDBOX_ROOT_VARIABLE`, `applyFileSandbox`, `describeLeftovers`, `emptyFileSandbox`, `leftoverFiles` and `sandboxDirectory`, imported through the `@tests/file-sandbox` alias.
- **`tests/support/environment.ts`**: `setEnvironment` sets the sandbox root and the `NODE_*` path settings that the tests then read back.
- **`src/infrastructure/config/store.ts`**: `currentEnvironment()` is how the tests read the rewritten path settings.

## Notes
- The `emptyFileSandbox` safety test creates its own "outside" temp directory and removes it by hand at the end.
- Because `leftoverFiles` ignores empty directories, a test that only creates directories is not reported as leaving files behind.
=======
Unit tests for the test-support module `tests/support/file-sandbox.ts`, which keeps test runs from writing to the developer's machine. The tests check both halves of its job: that file-writing settings are redirected into a per-test-file sandbox, and that files left behind are found and attributed to the test file that wrote them. They use real directories under an OS temp root rather than a mocked `fs`, because what matters is what ends up on disk.

## Key elements
- **`TEST_PATH`**: a test path inside the repo, used as the input jest would normally report.
- **`touch(file)`**: helper that creates the parent directory and writes a one-byte file.
- **`beforeEach` / `afterEach`**: create a fresh temp root with `mkdtemp`, set `FILE_SANDBOX_ROOT_VARIABLE` to it through `setEnvironment`, and remove it afterwards.
- **`sandboxDirectory` tests**: the directory is named after the repo-relative test path with separators flattened (`/` becomes `__`).
- **`applyFileSandbox` tests**:
  - It points `NODE_PUBLIC_PATH`, `NODE_QUARANTINE_PATH` and `NODE_UPLOAD_STAGING_PATH` into the test file's sandbox, under `public`, `quarantine` and `uploads`.
  - It throws when no sandbox root is set. The error names the root variable.
  - It throws when jest gives no test path (`'no test path'`).
- **`emptyFileSandbox` tests**:
  - It deletes files written in all three directories.
  - It rejects a setting that points outside the sandbox root (`NODE_PUBLIC_PATH is outside`) and deletes nothing there.
- **`leftoverFiles` tests**:
  - It returns `[]` for a missing root.
  - It ignores empty directories.
  - It groups nested files by sandbox, sorted by name, with paths relative to the sandbox.
- **`describeLeftovers` test**: the message names each offending test file by its real path, then lists its files indented beneath it.

## Relationships
- **`tests/support/file-sandbox.ts`** (imported as `@tests/file-sandbox`): the module under test. It provides `FILE_SANDBOX_ROOT_VARIABLE`, `applyFileSandbox`, `describeLeftovers`, `emptyFileSandbox`, `leftoverFiles` and `sandboxDirectory`.
- **`tests/support/environment.ts`** (imported as `@tests/environment`): `setEnvironment` sets the sandbox root and the `NODE_*` path settings.
- **`src/infrastructure/config/store.ts`**: `currentEnvironment()` is read to check the redirected paths, and to find the files to create in the cleanup tests.

## Notes
- Each test makes its own temp root, and the outside-root test makes a second temp directory and removes it itself.
- The tests rely on the environment store, not on `process.env` directly. Settings are changed only through `setEnvironment`.
>>>>>>> core
