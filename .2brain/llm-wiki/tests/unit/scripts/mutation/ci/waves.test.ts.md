---
source: tests/unit/scripts/mutation/ci/waves.test.ts
generated_at: 2026-12-14T16:47:18.064218+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/ci/waves.test.ts

## Purpose
Unit tests for `scripts/mutation/ci/waves.ts`, the planner for the GitHub mutation-testing sweep. The central invariant under test is that no line of the scope is ever dropped: each test either verifies that line coverage survives a planning step, or verifies the rule that turns a shard's outcome into its next step.

## Key elements
- **Helpers**
  - `file(name, lines)` builds a `ScopeFile` whose `physicalLines` is `lines` × 1.2, rounded.
  - `coverage(units)` returns the sorted set of covered line numbers per file, computed with `spanOf`.
  - `allLines(n)` returns `1..n`.
  - `everyShard(plan)` concatenates a plan's `shards` and `backlog`.
  - `outcomes(entries)` builds a `Map` of shard name to `ShardOutcome`.
- **`unitsOf`**
  - A file that fits `SHARD_LINES` stays whole.
  - A larger file is cut into contiguous slices that cover every physical line exactly once.
- **`splitUnit`**
  - Cuts a unit into `SPLIT_FACTOR` slices over the same lines.
  - A unit too small to split is refused (the test asserts `toBeUndefined`).
- **`packUnits`**
  - A slice always gets a shard to itself.
  - Shards of whole files never exceed `SHARD_LINES`.
- **`firstWave`**
  - Covers every line of the scope.
  - Gives shards unique names, starting with `w1-000`.
  - Caps a wave at `MAX_SHARDS_PER_WAVE` and puts the overflow in `backlog`.
- **`nextWave`** (the failure-handling rules)
  - A `reported` shard is dropped.
  - A timed-out multi-file shard is split into one shard per file.
  - A timed-out single file is sliced over the same lines.
  - A crashed shard is retried unchanged and renamed (`w2-000`), with `errors` incremented. After `MAX_ERROR_RETRIES` retries it moves to `abandoned`.
  - A shard with no recorded outcome counts as crashed.
  - A timed-out slice too small to split is treated as a crash, so it cannot retry forever.
  - Retries run before the backlog, and backlog shards are renamed for the new wave.
- **`outcomeOf(exitCode, reportExists)`**
  - A report on disk wins over any exit code, giving `reported`.
  - Exit codes 124 and 137 without a report give `timeout`.
  - Any other exit code without a report gives `error`.
- **`strykerArguments`**
  - Returns `{ mutate, slice }`.
  - `mutate` is a comma-joined file list.
  - `slice` is `''` for whole files, or `"from-to"` for a slice, in the format `MUTATION_SLICE` expects.

## Relationships
This file tests the planner module `scripts/mutation/ci/waves.ts`, imported by relative path (types `CiShard`, `ScopeFile`, `ShardOutcome` and `Unit`, plus the functions and constants above). None of the listed graph neighbors (audit, contracts and docs scripts) are imported or exercised by this file.

## Notes
- Tests use global `describe`/`it`/`expect` with no explicit import, so a test runner that provides these globals is assumed.
- Shard names follow `w<wave>-<index>`. Retried and backlog shards are renamed for the wave they run in.
- Several test titles interpolate the constants (`SPLIT_FACTOR`, `MAX_SHARDS_PER_WAVE`, `MAX_ERROR_RETRIES`), so the titles change if the constants do.
