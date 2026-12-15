---
source: tests/support/setup-environment-reset.ts
source_sha256: 84881e9c86e2bb53727305b504e8a669dec7e5b1eda7181b0547aea921bb916c
context_sha256: 2b4ef899e5d282f194775661bec528362e2b49675f86e3224d6a575284e15d0b
generated_at: 2026-12-14T16:05:25.492277+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/setup-environment-reset.ts

## Purpose
A per-test-file Jest bootstrap that ensures every test case starts with the environment overrides its file began with. Without it, an override left in place by one case leaks into later cases, and the case that fails is not the one that set it. Resetting automatically makes "restore after" something a test cannot forget.

## Key elements
- `markEnvironmentOverrides()` (called at module load): snapshots whichever overrides are in place at that point as the starting state every case is reset to.
- `afterEach` hook: after each case in the file, in any `describe`, calls `resetEnvironmentOverrides()` and then `restoreProcessEnvironment()`.

## Relationships
- `src/infrastructure/config/store.ts`: provides `markEnvironmentOverrides` and `resetEnvironmentOverrides`, which hold the snapshot and the reset. This file calls them.
- `tests/support/environment.ts`: provides `restoreProcessEnvironment`, which is called after each case alongside the config store reset.

## Notes
- It is a `setupFilesAfterEnv` entry and must be listed **after** `setup-file-sandbox.ts`. The mark then includes the file sandbox's directories as part of the starting point.
- The snapshot is taken once per test file, when the setup module loads, not per case. Overrides set later at file level or in `beforeAll` are not part of it.
