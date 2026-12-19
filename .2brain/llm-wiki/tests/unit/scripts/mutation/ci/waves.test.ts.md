---
source: tests/unit/scripts/mutation/ci/waves.test.ts
source_sha256: 24db34c42eba7fdf484b5ca860e447f2af4b75bd04dcabb7fe0973937182a367
context_sha256: 77a44c5da68e031f19731556b0d298c74fb5b4163411c8d33f10b8b8febb5ef0
generated_at: 2026-12-19T12:49:56.771093+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/ci/waves.test.ts

## Purpose
Unit tests for `scripts/mutation/ci/waves.ts`, the planner for the GitHub mutation-testing sweep. The tests check that no line of the scope is dropped as shards are packed, split and retried. They also check the rule that turns a shard's failure into the next step.

## Key elements
- **Helpers**
  - `file(name, lines)` builds a `ScopeFile` whose `physicalLines` is `lines × 1.2`, rounded.
  - `coverage(units)` returns the sorted set of lines covered per file, using `spanOf`.
  - `allLines(n)` returns `1..n`.
  - `everyShard(plan)` returns a plan's shards plus its backlog.
  - `outcomes(entries)` builds the shard-name-to-outcome `Map`.
- **`unitsOf`**
  - A file that fits `SHARD_LINES` stays whole.
  - A larger file is cut into contiguous slices that cover every physical line exactly once.
- **`splitUnit`**
  - Cuts a unit into `SPLIT_FACTOR` slices over the same lines.
  - Refuses a unit that is too small to split (the test expects `toBeUndefined`).
- **`packUnits`**
  - A slice always gets a shard of its own, because `MUTATION_SLICE` applies to the whole run.
  - Shards of whole files never exceed `SHARD_LINES`, and no file is lost.
- **`firstWave`**
  - Covers every line of the scope.
  - Gives shards unique names, starting at `w1-000`.
  - Caps a wave at `MAX_SHARDS_PER_WAVE` and carries the overflow in `backlog`.
- **`nextWave`**
  - A `reported` shard is dropped.
  - A timed-out multi-file shard is split into one shard per file.
  - A timed-out single file is sliced over the same lines.
  - A crashed shard is retried `MAX_ERROR_RETRIES` time, then moved to `abandoned`.
  - A shard with no recorded outcome counts as crashed.
  - A timed-out slice that is too small to split is retried as a crash.
  - Retries run before the backlog, and shards are renamed for the new wave (`w2-…`).
- **`outcomeOf(exitCode, hasReport)`**
  - A report on disk means `reported`, whatever the exit code.
  - Exit codes 124 and 137 without a report mean `timeout`.
  - Any other exit code without a report means `error`.
- **`strykerArguments`**
  - Returns `{ mutate, slice }`.
  - `mutate` is the comma-joined file list.
  - `slice` is `''` for whole files, or `"from-to"` for a slice.

## Relationships
The only module under test is the planner it imports from `scripts/mutation/ci/waves`. It is imported for the types `CiShard`, `ScopeFile`, `ShardOutcome` and `Unit`, and for the functions and constants listed above. The test file does not import any of the listed graph neighbors, such as the `scripts/audit`, `scripts/contracts`, `scripts/docs` and `scripts/ci` files. None of them interact with it in the visible content.

## Notes
- Tests assert on coverage, not on shard layout. A "nothing dropped" check compares line sets from `coverage()`.
- Test titles interpolate the constants (`SPLIT_FACTOR`, `MAX_SHARDS_PER_WAVE`, `MAX_ERROR_RETRIES`), so the tests follow whatever values those constants have.
- Coverage is measured in `physicalLines`, not the non-blank `lines`. `lines` is what the packing cap counts.
