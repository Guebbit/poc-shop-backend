---
source: scripts/mutation/mutate-scope.ts
generated_at: 2026-12-19T10:43:12.009010+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/mutate-scope.ts

## Purpose
Computes the Stryker mutation-testing scope by reading the `mutate` globs from `stryker.json` rather than keeping a hand-copied module list. The module comments say a hand-copied list drifted once, leaving several modules unmeasured for a month. It provides the file list with line counts that shards are sized by, and an `isMutable` check for callers that already have their own file list.

## Key elements
- `isMutable(file, patterns?)` returns true when a repo-root-relative, POSIX-separated path matches at least one plain glob and no `!`-prefixed glob. It matches with `minimatch`. `patterns` defaults to `stryker.json`'s `mutate`, and tests can pass their own.
- `mutableFiles()` walks `src/` recursively, collects `.ts` files, converts them to repo-relative POSIX paths, and keeps those that pass `isMutable`.
- `lineCount(file)` counts non-blank lines. It is an approximation of Stryker's mutable lines, used to size shards.
- `scopeWithLines()` returns `{ file, lines }[]` for every mutable file, in the shape `packIntoShards` expects.
- `changedMutable(changed, mutable)` is a pure set intersection of a diff's files with the mutable list. It uses no git or filesystem access. A file the branch deleted drops out because it is no longer in `mutableFiles()`.
- Internal `mutatePatterns()` reads and parses `stryker.json` on every call. The file is not cached, because this is a short-lived CLI.

## Relationships
- Imports `REPO_ROOT` from `scripts/modules-on-disk.ts` to locate `stryker.json` and `src/`.
- `scripts/mutation/run-diff.ts` uses this scope for its changed-files diff. The doc comment says it keeps its entrypoint a thin wrapper around `changedMutable`.
- `scripts/mutation/run-shards.ts` and `scripts/mutation/ci/cli.ts` are graph neighbors. The shard-sizing output (`scopeWithLines`) is described as feeding `packIntoShards`.
- Tests: `tests/unit/scripts/mutation/mutate-scope.test.ts` covers this file directly. `tests/unit/scripts/mutation/ci/waves.test.ts` is a related neighbor.

## Notes
- Only `src/` is walked. Patterns that target anything outside `src/` are never reached by `mutableFiles()`.
- `changedMutable` deliberately does not re-apply the globs. It relies on `mutableFiles()` being the single source of scope, so two glob evaluations can't drift apart.
- Stryker uses its own pinned `minimatch` (10.x). The comment says the `stryker.json` patterns match the same under both versions.
- Paths passed to `isMutable` must be repo-relative with `/` separators, not OS-native.
