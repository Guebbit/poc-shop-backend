---
source: tests/support/setup-file-sandbox.ts
source_sha256: 40b94678da4519ecddcddac06c441d8aebba9b6b65f1de391b206261f1b0d04b
context_sha256: cf9bacc71595692b9e327dcd89ac27789d8aa8363b5f0a3b48f012dd499d93c0
generated_at: 2026-12-14T16:05:45.267185+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/setup-file-sandbox.ts

## Purpose
Per-test-file Jest bootstrap that redirects the application's file writes into a sandbox named after the test file currently running. It is a `setupFilesAfterEnv` entry, not part of `setup.ts`, because only at that stage does Jest know which test file is about to run.

## Key elements
- **Module side effect:** on import, calls `applyFileSandbox(expect.getState().testPath)`. It has no exports.
- **`expect.getState().testPath`:** Jest's path of the test file the setup is running for. It is the only input passed to the sandbox.

## Relationships
- Imports `applyFileSandbox` from `./file-sandbox`, which implements the sandboxing. This file only supplies the test path. See `file-sandbox.ts` for the details of how the redirection works.

## Notes
- It must be registered under Jest's `setupFilesAfterEnv`. `expect` is only available at that stage, and the test path is only known there.
- It runs once per test file, so each file gets its own sandbox.
