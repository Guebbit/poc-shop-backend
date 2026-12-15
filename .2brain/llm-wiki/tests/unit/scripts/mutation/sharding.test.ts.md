---
source: tests/unit/scripts/mutation/sharding.test.ts
source_sha256: 13d908f9a2ab2e24bf46d918174145b2b17c22c51b85028e3f5d6a559dbb51c8
context_sha256: 3e2ba21ba01615a136d2a51a5e3228a99e40a01ab94774413131ca4f951b13b8
generated_at: 2026-12-14T16:47:42.102805+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/sharding.test.ts

## Purpose
Unit tests for `packIntoShards` in `scripts/mutation/sharding.ts`, which splits the local full mutation sweep into shards balanced by line count. Tests run against synthetic `{file, lines}` lists, never a real directory walk. That directory-walking half lives in `scripts/mutation/mutate-scope.ts` and has its own test, mirroring the `check-baseline.ts` / `baseline.ts` split in the same directory.

## Key elements
- `files(...entries)`: local helper that turns `[name, lines]` pairs into `{file, lines}` objects.
- `describe('packIntoShards')` cases:
  - **Every file in exactly one shard**: the comma-split `mutate` strings contain all input files, and the shards' `lines` sum to the input total.
  - **Explicit target**: `packIntoShards(input, 2500)` on 10 files of 500 lines yields 2 shards. The default target would give 9, per the test's comment.
  - **Shard count from target**: 10 files of 500 lines yield `Math.ceil(5000 / TARGET_LINES_PER_SHARD)` shards, so the count depends on total lines, not file count.
  - **Lopsided input balance**: one 6000-line file plus twenty 50-line files. The max/min shard line ratio must be at most `6000 / 50`. That bound comes from the unsplittable huge file, so it holds whatever `TARGET_LINES_PER_SHARD` is.
  - **No empty shard**: a single 10-line file gives a shard with a non-empty `mutate`.
  - **Determinism**: the same input produces an equal result when planned twice.

## Relationships
- Imports `TARGET_LINES_PER_SHARD` and `packIntoShards` from `scripts/mutation/sharding.ts`, the only module under test.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is a sibling test in the mutation test tree. This file has no direct code dependency on it.

## Notes
- Shard objects have at least a `mutate` (comma-separated file list) and a `lines` (total) field, as used in the assertions.
- The balance test exists because one module (`account`) alone once set the wall clock for the whole matrix.
- The deterministic-naming test only checks that two runs on the same input are equal. It does not assert specific shard names.
