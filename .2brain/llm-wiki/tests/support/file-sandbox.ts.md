---
source: tests/support/file-sandbox.ts
source_sha256: f43e2f2660b7f9af013348db66ab8ec6b89ac1f0be4afbaec4e801fb1dfe7680
context_sha256: 58a8b14cd31dc8607234be670efad9a87822933188a1bdc165c7667c4939076e
generated_at: 2026-12-14T16:01:02.438163+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/file-sandbox.ts

## Purpose
Redirects every file-writing application setting to a per-test-file directory under a per-jest-instance sandbox root, so tests never write into the repository's or developer's real directories. It also provides the helpers teardown uses to detect and report files a test failed to clean up.

## Key elements
- `FILE_SANDBOX_ROOT_VARIABLE` (`NODE_TEST_FILES_ROOT`): the variable through which `global-setup.ts` hands the sandbox root to workers.
- `SANDBOXED_VARIABLES` (internal): maps `NODE_PUBLIC_PATH`, `NODE_QUARANTINE_PATH`, `NODE_UPLOAD_STAGING_PATH`, `NODE_DOCUMENT_STORE_PATH` and `NODE_ACCOUNT_EXPORT_STORE_PATH` to the subdirectories `public`, `quarantine`, `uploads`, `documents` and `exports`.
- `sandboxDirectory(root, testPath)`: returns `<root>/<repo-relative test path with separators replaced by "__">`.
- `applyFileSandbox(testPath)`: calls `overrideEnvironment` to point every sandboxed setting at that test file's directory. It throws if `testPath` is missing or the root is unset.
- `emptyFileSandbox()`: recursively deletes the current test file's sandbox directories. It throws if any setting is unset or resolves outside the sandbox root.
- `leftoverFiles(root)`: returns `SandboxLeftovers[]` (`{ sandbox, files }`) for every sandbox that still holds files, sorted by name. Directories are ignored, and a missing root yields an empty result.
- `describeLeftovers(leftovers)`: builds the teardown failure message, listing each test file (with `__` turned back into `/`) and its leftover files.
- `fileExists(target)`: a `stat`-based check that resolves `false` on any rejection.

## Relationships
- Depends on `src/infrastructure/config/store.ts` for `currentEnvironment` (reads the root and the current settings) and `overrideEnvironment` (applies the sandbox).
- Depends on `./paths` for `REPO_ROOT`.
- The listed contract, integration, fuzz and cross-cutting tests (account, invoicing, notes, products, image ACL, orphaned images, export isolation and so on) are the suites that write files. They use `emptyFileSandbox` and `fileExists` to clean up and to assert on written files.

## Notes
- Only relative imports are allowed, because `globalSetup` and `globalTeardown` load this file outside `moduleNameMapper`.
- `global-setup.ts` creates the sandbox root and `global-teardown.ts` deletes it. Teardown uses `leftoverFiles` and `describeLeftovers`, and `applyFileSandbox` is meant to run before each test file loads.
- The sandbox is applied as an override rather than a `process.env` write, because the config store reads `process.env` only once.
- Values are assigned unconditionally, not with `??=`. A value from `.env` or the shell would name a real directory.
- Teardown fails the run, naming the test file, if any file remains. Each test must remove the files it causes.
- If a jest instance is killed, the next run sweeps its root.
- `applyFileSandbox` throws when no `globalSetup` ran. Falling back to the real directories would cause the pollution this module exists to prevent.
