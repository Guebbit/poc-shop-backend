---
source: scripts/mutation/mutate-scope.ts
generated_at: 2026-12-14T10:26:40.694675+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/mutate-scope.ts

## Purpose
Computes Stryker's mutation scope by reading the `mutate` globs from `stryker.json` at call time, rather than keeping a hand-copied module list. The comments say a copied list drifts when modules are added, which is how several modules went unmeasured. It lists every mutable `.ts` file with a line count for sizing shards, and exposes `isMutable` for callers that already have their own file list.

## Key elements
- `isMutable(file, patterns?)` – Takes a repo-root-relative, POSIX-separated path. Returns true if it matches any plain `mutate` pattern and no `!`-prefixed pattern, using `minimatch`. `patterns` defaults to `stryker.json`'s `mutate`, and tests can pass their own.
- `mutableFiles()` – Recursively walks `src/` under `REPO_ROOT` for `.ts` files. It converts the paths to repo-relative POSIX form and keeps those that pass `isMutable`.
- `lineCount(file)` – Counts the non-blank lines in a file. It is described as close enough to Stryker's mutable-line notion to size a shard by.
- `scopeWithLines()` – Returns `{ file, lines }[]` for every mutable file, which is the shape `packIntoShards` expects.
- `changedMutable(changed, mutable)` – A pure set intersection that keeps the changed files that are in the mutable list. It does no git or filesystem access.
- `mutatePatterns` (internal) – Reads and parses `stryker.json` on every call. The file is not cached, because this is a short-lived CLI.

## Relationships
- Imports `REPO_ROOT` from `scripts/modules-on-disk.ts` to locate `stryker.json` and `src/`.
- `scripts/mutation/run-diff.ts` is the intended consumer of `isMutable` and `changedMutable`. The comments say its entrypoint is a thin wrapper around `changedMutable`.
- `scripts/mutation/run-shards.ts` and `scripts/mutation/ci/cli.ts` are listed neighbors. The comments only say `scopeWithLines` produces input for `packIntoShards`, so sharding is the likely use, but the imports are not visible here.
- `tests/unit/scripts/mutation/mutate-scope.test.ts` tests this file and is the case the comment has in mind when it says a test can supply its own patterns. `tests/unit/scripts/mutation/ci/waves.test.ts` is also a neighbor, but the file does not show how it uses this module.

## Notes
- `mutableFiles()` only walks `src/`. A pattern in `stryker.json` that covers files outside `src/` would not be found by it. `isMutable` would still match such a path if it were passed in directly.
- `changedMutable` intersects with the walked tree instead of re-applying the globs. A file the diff names but the branch later deleted therefore drops out without a separate existence check.
- Stryker matches with its own pinned `minimatch` 10.x, while this script uses the repo's `minimatch`. The comments say the `stryker.json` patterns match the same under both.
