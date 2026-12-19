---
source: tests/unit/scripts/mutation/ci/waves.test.ts
source_sha256: 24db34c42eba7fdf484b5ca860e447f2af4b75bd04dcabb7fe0973937182a367
<<<<<<< HEAD
context_sha256: 0ce4369ff182dc0fb367cb4567485453dfc8c1c2fa510158399b3d2d1fccf88a
generated_at: 2026-12-15T06:46:41.585698+00:00
=======
context_sha256: 77a44c5da68e031f19731556b0d298c74fb5b4163411c8d33f10b8b8febb5ef0
generated_at: 2026-12-19T06:39:00.099908+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/ci/waves.test.ts

## Purpose
<<<<<<< HEAD
Unit tests for `scripts/mutation/ci/waves.ts`, the planner behind the GitHub mutation-testing sweep. The tests protect one invariant: no line of the scope is ever dropped as shards are built, split, retried, or carried over. They also check the rule that turns a shard failure into its next step.

## Key elements
- **Helpers**
  - `file(name, lines)` builds a `ScopeFile` whose `physicalLines` is `Math.round(lines * 1.2)`.
  - `coverage(units)` returns the sorted set of covered lines per file, using `spanOf`. It is the "nothing dropped" oracle.
  - `allLines(n)` returns `1..n`.
  - `everyShard(plan)` returns shards plus backlog.
  - `outcomes(entries)` builds a `Map` of shard outcomes by name.
  - `planOf` (inside `nextWave`) builds a one-wave plan with an empty backlog.
=======
Unit tests for `scripts/mutation/ci/waves.ts`, the planner for the GitHub mutation-testing sweep. The central invariant is that no line of the scope is ever dropped. Each test either checks that coverage survives a planning step, or checks the rule that turns a shard's failure into the next wave's work.

## Key elements
- **Helpers**
  - `file(name, lines)` builds a `ScopeFile` whose `physicalLines` is `lines` × 1.2, rounded.
  - `coverage(units)` returns the sorted set of covered lines per file, using `spanOf`.
  - `allLines(n)` returns the lines 1..n.
  - `everyShard(plan)` returns `shards` and `backlog` together.
  - `outcomes(entries)` builds a `Map` of outcomes by shard name.
  - `planOf` (inside the `nextWave` tests) builds a one-wave plan.
>>>>>>> core
- **`unitsOf`**
  - A file that fits `SHARD_LINES` stays whole.
  - A bigger file is cut into contiguous slices that cover every physical line exactly once.
- **`splitUnit`**
  - Cuts a unit into `SPLIT_FACTOR` slices over the same lines.
<<<<<<< HEAD
  - A unit too small to split is refused (the test asserts the result is `toBeUndefined`).
- **`packUnits`**
  - A slice is always packed alone, because its `MUTATION_SLICE` covers the whole run.
  - A shard of whole files never exceeds `SHARD_LINES`.
  - No file is lost.
- **`firstWave`**
  - Covers every physical line of the scope.
  - Shard names are unique, and the first is `w1-000`.
  - A wave is capped at `MAX_SHARDS_PER_WAVE` shards, and the overflow goes to `backlog`.
- **`nextWave`**
  - A reported shard is dropped.
  - A timed-out multi-file shard is split into one shard per file.
  - A timed-out single file is sliced into `SPLIT_FACTOR` pieces with the same coverage.
  - A crashed shard is retried unchanged (renamed `w2-000`, `errors: 1`). After `MAX_ERROR_RETRIES` it moves to `abandoned`.
  - A shard with no recorded outcome counts as crashed.
  - A timed-out slice too small to split is treated as a crash, so it can't loop forever.
  - Retries run before the backlog, and shards are renamed for the new wave.
- **`outcomeOf(exitCode, hasReport)`**
  - A report on disk wins over any exit code, giving `reported`.
  - Exit codes 124 and 137 without a report give `timeout`.
  - Anything else without a report gives `error`.
- **`strykerArguments`**
  - Returns `{ mutate, slice }`.
  - `mutate` is the comma-joined file list.
  - `slice` is `''` for whole files, or `from-to` (e.g. `40-90`) for a slice.

## Relationships
The only module under test is `scripts/mutation/ci/waves`. It supplies the types `CiShard`, `ScopeFile`, `ShardOutcome` and `Unit`, and the functions and constants listed above. The test file imports nothing else.

The graph neighbors (`scripts/audit/*`, `scripts/contracts/*`, `scripts/docs/*`) are not imported or exercised here. Any link to them is only through the shared `scripts/` tree.

## Notes
- Coverage is measured against `physicalLines` (blank lines included), not the non-blank `lines` count. Shard-size caps use `lines`.
- `describe` titles interpolate the constants (`SPLIT_FACTOR`, `MAX_SHARDS_PER_WAVE`, `MAX_ERROR_RETRIES`), so the test names follow the configured values.
- `toSorted` is used in the `coverage` helper.
=======
  - A unit too small to split is refused (the test expects the result to be undefined).
- **`packUnits`**
  - A slice always gets a shard to itself, because `MUTATION_SLICE` covers the whole run.
  - Shards of whole files never exceed `SHARD_LINES`.
  - No unit is lost.
- **`firstWave`**
  - Covers the full scope with unique shard names, the first being `w1-000`.
  - Caps a wave at `MAX_SHARDS_PER_WAVE` and carries the excess in `backlog`.
- **`nextWave`**
  - A `reported` shard is dropped.
  - A timed-out multi-file shard is split into one shard per file.
  - A timed-out single file is split into `SPLIT_FACTOR` slices over the same lines.
  - A crashed shard is retried unchanged, with `errors` incremented and renamed `w2-000`. It is moved to `abandoned` after `MAX_ERROR_RETRIES`.
  - A shard with no recorded outcome counts as crashed.
  - A timed-out slice too small to split is treated as a crash, so it can't retry forever.
  - Retries run before the backlog, and shards are renamed for the new wave.
- **`outcomeOf(exitCode, hasReport)`**
  - A report on disk means `reported`, whatever the exit code.
  - Exit codes 124 and 137 without a report mean `timeout`.
  - Any other exit code without a report means `error`.
- **`strykerArguments`**
  - Returns `{ mutate, slice }`.
  - `mutate` is the comma-joined file list.
  - `slice` is `''` for whole files, or `from-to` (for example `40-90`) for a slice.

## Relationships
- Imports types and functions only from `scripts/mutation/ci/waves`. It has no runtime link to the other listed graph neighbors (audit, contracts, docs and CI-watchdog scripts). They are probably related only through the test-tree or dependency graph, not through anything in this file.
- Uses the global `describe`, `it` and `expect`, with no explicit test-framework import.

## Notes
- Tests assert on exported constants (`SHARD_LINES`, `SPLIT_FACTOR`, `MAX_SHARDS_PER_WAVE`, `MAX_ERROR_RETRIES`), so they follow tuning changes. Some test titles interpolate these constants.
- Coverage is measured in physical lines, not non-blank `lines`. The `file` helper deliberately makes the two differ.
>>>>>>> core
