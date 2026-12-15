---
source: scripts/mutation/mutate-scope.ts
generated_at: 2026-12-15T05:59:26.193416+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/mutate-scope.ts

## Purpose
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
