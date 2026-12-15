---
source: tests/unit/infrastructure/adapters/filesystem.test.ts
source_sha256: ae4b453b80f621bc099ac2ecae722984448d0fa7ae8e53cc0f21b0da33cb518e
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:13:05.982612+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/filesystem.test.ts

## Purpose
Jest unit tests for the filesystem adapter at `@infrastructure/adapters/filesystem`. The main focus is `moveFile`, which must work when the staging directory (system temp, often tmpfs) and the destination (public directory) are on different devices. In that case `rename` fails with `EXDEV`, so the copy-then-unlink fallback is the path that normally runs in production. The file also covers `toPosixPath`, `reapDirectory` and `pruneUnreferenced`.

## Key elements
- **Setup helpers**: `root` is a fresh `mkdtemp` directory per test, removed in `afterEach`. `stage(name, contents)` writes a file under it and returns the path.
- **`afterEach` cleanup**: calls `jest.dontMock('node:fs/promises')` and `jest.resetModules()`. Each test imports the adapter dynamically (`await import(...)`) so module mocks take effect.
- **`describe('moveFile')`**:
  - Moves the file with its contents intact and nothing left at the source.
  - Overwrites an existing destination.
  - Rejects when the destination directory is missing.
  - Cross-device block: `rename` is mocked to reject with `EXDEV`. The result must match the fast path. A non-`EXDEV` error (`EACCES`) must still be thrown, not retried as a copy.
- **`describe('toPosixPath')`**: rewrites every backslash, leaves already-posix paths unchanged (idempotent), and leaves paths with no separators unchanged.
- **`describe('reapDirectory')`**: `reapDirectory(dir, cutoff, label)` returns `{ checked, reaped }`.
  - Deletes files whose mtime is at or before the cutoff and keeps newer ones.
  - Leaves subdirectories alone.
  - Skips an entry that is gone by the time it is checked, using a dangling symlink to simulate this.
  - Returns zeros for a nonexistent directory instead of throwing.
- **`describe('pruneUnreferenced')`**: `pruneUnreferenced(dir, keepSet, minAgeMs?)` returns `{ checked, reaped }`.
  - Deletes files not named in `keep`.
  - Leaves subdirectories alone.
  - Returns zeros for a nonexistent directory.
  - Spares unreferenced files younger than the minimum age.
  - If `stat` fails with `EACCES`, keeps the file and warns through the logger with `{ file, error }`.
  - A further test mocks `stat` to answer `ENOENT` for a file that vanished between listing and stat. Its title says the adapter stays silent about this, but the rest of the test is not visible.

## Relationships
- The dependency graph lists no neighbors for this file.
- It imports the code under test, `@infrastructure/adapters/filesystem`, lazily inside each test.
- It also imports `@infrastructure/adapters/logger` in one test and spies on the logger's `warn` method.
- It uses `node:fs/promises` for fixtures and `node:fs`, `node:os` and `node:path` for helpers. `node:fs/promises` is mocked in the failure-injection tests, with the real module spread in so every other call stays real.

## Notes
- The module mocks persist across `resetModules`, so they must be reversed with `dontMock` plus `resetModules`. The `afterEach` does this.
- The `EXDEV` and `EACCES` failures are injected with mocks, so the tests don't depend on the host's mount layout or on running as non-root.
- A failed move must throw. The tests say a silent failure would leave the database recording a URL for missing bytes.
