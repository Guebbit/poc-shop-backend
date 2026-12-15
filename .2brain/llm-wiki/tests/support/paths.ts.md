---
source: tests/support/paths.ts
source_sha256: d2e9cce8a9a2223ee48047573beb1c9c95e9757c287cadf37bfa18fa924ccd48
context_sha256: 4f543781ea45e1a01cb35b0979b0e2d6f0da2884cf89697f0a8d8e7d550ae370
generated_at: 2026-12-14T16:02:59.118176+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/paths.ts

## Purpose
Shared path helpers for tests that need to walk the repository by hand (for example, reading every module's contract fragment or checking that a generated file is current). Paths are derived from `__dirname`, not `process.cwd()`, so they are correct wherever jest is launched.

## Key elements
- `REPO_ROOT`: absolute path to the repository root (`tests/support/` → two levels up).
- `MODULES_ROOT`: `src/modules` under `REPO_ROOT`, which holds one subdirectory per module.
- `isDeployed(moduleName)`: returns whether `src/modules/<moduleName>` exists in this checkout. It takes the folder name under `src/modules/`.

## Relationships
- The listed test files (contract, cross-cutting, broker, and per-module unit/integration tests) depend on these helpers to locate files and modules on disk.

## Notes
- This file may use only relative and `node:*` imports. Its header comment says `file-sandbox.ts` pulls `REPO_ROOT` from here, and `globalSetup`/`globalTeardown` load that file outside `moduleNameMapper`. An aliased import anywhere on that chain would resolve on the developer's machine instead of in jest's worker.
- Use `isDeployed` to filter tests that assert an exact expected set of things a module owns. Deleting a module then shrinks the expectation instead of failing it. The check stays exact for the modules that remain.
