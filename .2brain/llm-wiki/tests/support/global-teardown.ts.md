---
source: tests/support/global-teardown.ts
source_sha256: ac72334028b2d3f57d9bdd80df04e6352d6dca2c0585a35b13b41afcc15abcd2
context_sha256: da22b151020d05c2d9456e215e29f35986b51ea7c90f9b1da66c3ab37ba802d7
generated_at: 2026-12-14T16:01:16.418858+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/global-teardown.ts

## Purpose
Jest `globalTeardown` that runs once per jest instance, after the last worker exits. It stops the shared in-memory Mongo server started by `globalSetup`, removes this instance's temp directories, and fails the run if any test file left files behind in its sandbox.

## Key elements
- `globalTeardown` (default export): async function that does the following, in order:
  1. Stops `globalThis.__testMongoServer` if it exists. Errors are swallowed.
  2. Removes `instanceDataRoot()` recursively. Errors are swallowed.
  3. Calls `leftoverFiles(instanceFilesRoot())` to collect leftovers.
  4. Removes `instanceFilesRoot()` recursively. Errors are swallowed.
  5. Throws `Error(describeLeftovers(leftovers))` if any leftovers were found.

## Relationships
- `global-setup.ts`: supplies `instanceDataRoot`, `instanceFilesRoot` and the `TestGlobals` type, and it started the Mongo server that is stopped here. The comments point to a note in that file explaining why cleanup is per-instance and why a killed instance is swept by the next run.
- `file-sandbox.ts`: supplies `leftoverFiles` (scans the files root for leftovers) and `describeLeftovers` (builds the error message). The thrown error names this file as the one test files must use to clean up after themselves.

## Notes
- Cleanup is best-effort except for sandbox leftovers. Stopping Mongo and removing temp files never fail a finished run.
- Leftover files are detected before the directory is deleted. The machine stays clean even when the run fails.
- Only this instance's roots are deleted. A killed instance does not run teardown, so its files are swept by the next run, not by this one.
