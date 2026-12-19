---
source: scripts/mutation/mutate-scope.ts
<<<<<<< HEAD
generated_at: 2026-12-15T05:59:26.193416+00:00
=======
generated_at: 2026-12-19T06:05:53.324512+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/mutate-scope.ts

## Purpose
<<<<<<< HEAD
Computes the Stryker mutation-testing scope by reading the `mutate` globs from `stryker.json`, instead of keeping a hand-copied module list that would drift. It gives callers the list of mutable `.ts` files, a line count per file for sizing shards, and a way to check whether a given file is in scope.

## Key elements
- `isMutable(file, patterns?)` checks whether a repo-root-relative, POSIX path is in scope. A file is in scope if it matches any plain pattern and no `!`-prefixed pattern, matched with `minimatch`. `patterns` defaults to `stryker.json`'s `mutate`, and tests can pass their own.
- `mutableFiles()` walks `src/` recursively, collects `.ts` files, converts them to repo-relative POSIX paths, and keeps those that pass `isMutable`.
- `lineCount(file)` counts non-blank lines in a file. It is an approximation of Stryker's notion of mutable lines, used to size shards.
- `scopeWithLines()` maps `mutableFiles()` to `{ file, lines }[]`, the shape `packIntoShards` expects.
- `changedMutable(changed, mutable)` is a pure set intersection of a changed-file list with the mutable list. It does no git or filesystem access.
- `mutatePatterns()` (private) reads and parses `stryker.json` on every call.

## Relationships
- Imports `REPO_ROOT` from `scripts/modules-on-disk.ts` to locate `stryker.json` and `src/`.
- `scripts/mutation/run-diff.ts` uses it to find which changed files Stryker would mutate. The `isMutable` and `changedMutable` docs name `run-diff.ts` as a consumer.
- `scripts/mutation/run-shards.ts` and `scripts/mutation/ci/cli.ts` are graph neighbors. The file's doc comments only say that `scopeWithLines()` produces the input `packIntoShards` wants.
- `tests/unit/scripts/mutation/mutate-scope.test.ts` covers this file. `tests/unit/scripts/mutation/ci/waves.test.ts` is also a graph neighbor.

## Notes
- `stryker.json` is read fresh on each call, which is fine for a short-lived CLI but wasteful in a long-running process.
- `mutableFiles()` only walks `src/`, so patterns that point outside `src/` never produce results.
- `changedMutable` relies on `mutableFiles()` being the scope. A file the branch deleted is absent from the tree, so it drops out without a separate existence check.
- This script matches globs with `minimatch`, while Stryker uses its own pinned copy (10.x). The source comment says `stryker.json`'s patterns match the same under both.
=======
Defines the Stryker mutation-testing scope by reading the `mutate` globs from `stryker.json` at call time. It does not keep a hand-copied module list. The file's header says a hand-maintained list drifted and left several modules unmeasured. The file also provides line counts for sizing shards and a way to intersect a diff with the scope.

## Key elements
- `isMutable(file, patterns?)` returns whether a repo-relative, POSIX-separated path is in scope. It uses gitignore-style matching with `minimatch`: the path must match at least one plain pattern and no `!`-prefixed pattern. `patterns` defaults to `stryker.json`'s `mutate`, and tests can pass their own.
- `mutableFiles()` walks `src/` recursively for `.ts` files and returns the ones `isMutable` accepts. Paths are repo-relative with `/` separators.
- `lineCount(file)` counts the non-blank lines in a file. It is an approximation used to size shards.
- `scopeWithLines()` returns `{ file, lines }[]` for every mutable file, which is the input `packIntoShards` expects.
- `changedMutable(changed, mutable)` is a pure set intersection of the changed files and the mutable files. It does no git or filesystem work.
- `mutatePatterns` is an internal helper that re-reads and parses `stryker.json` on every call.

## Relationships
- It imports `REPO_ROOT` from `scripts/modules-on-disk.ts` to resolve `stryker.json` and `src/`.
- `scripts/mutation/run-diff.ts` uses `isMutable` and `changedMutable` to limit a changed-files diff to what Stryker would mutate. The header names `run-diff.ts` as a caller, and the `changedMutable` comment says its entrypoint stays a thin wrapper around that function.
- `scripts/mutation/run-shards.ts` and `scripts/mutation/ci/cli.ts` are neighbors in the dependency graph. The sharding output (`scopeWithLines`) is shaped for `packIntoShards`. The file itself does not show how these two use it.
- `tests/unit/scripts/mutation/mutate-scope.test.ts` tests this file. `tests/unit/scripts/mutation/ci/waves.test.ts` is also a graph neighbor.

## Notes
- `minimatch` here is not the copy Stryker uses. The comments say Stryker pins its own 10.x copy, and the two read the same glob grammar. The comments also say `stryker.json`'s patterns match the same under either.
- `changedMutable` compares against the walked tree instead of re-applying globs to the diff. A file the diff names but the branch later deleted therefore drops out with no extra existence check.
- `mutableFiles()` only walks `src/`, so any `mutate` glob pointing outside `src/` is never returned.
- `lineCount` reads from disk and throws if the file is missing.
>>>>>>> core
