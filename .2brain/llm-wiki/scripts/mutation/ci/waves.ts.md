---
source: scripts/mutation/ci/waves.ts
source_sha256: 6b0fe375b6aa9d30f3be0c99b72c2284cf30c743f542f9a7d3c133e5d4a28820
context_sha256: 275ec0b9ca6a7782fe34caf60a0894e51a86c1788370c8721bd250792b5da729
generated_at: 2026-12-14T10:26:26.286430+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/ci/waves.ts

## Purpose

Pure planner for the GitHub mutation-testing sweep. It decides what each wave's matrix runs and what a failed shard becomes in the next wave. Per-line cost varies roughly 10× between files and can't be predicted cheaply. So the plan is allowed to be wrong: a shard that times out comes back as smaller pieces. All file I/O is left to `cli.ts`.

## Key elements

- **Vocabulary**: a *unit* is a whole file or a line slice of one. A *shard* is one matrix job, holding either several whole files or exactly one slice. A *wave* is one matrix of at most `MAX_SHARDS_PER_WAVE` shards.
- **Constants**
  - `MAX_SHARDS_PER_WAVE` = 256, GitHub's matrix job cap.
  - `SHARD_LINES` = 200, non-blank lines per shard and the size big files are sliced to.
  - `SPLIT_FACTOR` = 4, the number of pieces a timed-out shard is cut into.
  - `MAX_ERROR_RETRIES` = 1.
  - `MIN_SLICE_LINES` = 8, private.
- **Types**
  - `ScopeFile`: `file`, non-blank `lines` (the cost proxy) and `physicalLines`.
  - `Unit`: a `ScopeFile` plus an optional `slice`.
  - `CiShard`: `name` (`w<wave>-<index>`), `units` and `errors`.
  - `ShardOutcome`: `'reported' | 'timeout' | 'error'`.
  - `WavePlan`: `wave`, `scope`, `shards`, `backlog` and `abandoned`. It is uploaded as each wave's plan artifact.
- **`spanOf(unit)`**: returns the unit's slice, or `1..physicalLines` for a whole file.
- **`unitsOf(file)`**: keeps a file whole if `lines <= SHARD_LINES`, otherwise cuts it into `ceil(lines / SHARD_LINES)` slices. The private `cut` splits a range into contiguous, roughly equal slices and shares `lines` out proportionally.
- **`splitUnit(unit)`**: cuts a timed-out unit into `SPLIT_FACTOR` slices. It returns `undefined` if the span is shorter than `SPLIT_FACTOR * MIN_SLICE_LINES` (32 lines).
- **`packUnits(units)`**: puts each slice in a shard of its own. Whole files are packed first-fit-decreasing under the hard `SHARD_LINES` cap. Slice shards come first in the result.
- **`firstWave(scope)`**: builds wave 1 from the whole scope, with big files pre-sliced.
- **`nextWave(previous, outcomes)`**: builds the following wave from each previous shard's retry, with the old backlog appended after. Abandoned shards accumulate across waves. A shard with no entry in `outcomes` is treated like an error.
- **`retryOf`** (private): decides what each shard becomes.
  - `reported` produces no retry.
  - A timeout with more than one unit becomes one shard per unit.
  - A timeout with a single splittable unit becomes `SPLIT_FACTOR` slices.
  - Any other outcome retries the same work once, then abandons it.
  - Fresh pieces start with `errors: 0`.
- **`scheduleWave`** (private): names the queue, caps it at `MAX_SHARDS_PER_WAVE` and carries the overflow as `backlog`.
- **`outcomeOf(exitCode, hasReport)`**: a report on disk means `reported`. Otherwise exit code 124 or 137 means `timeout`, and anything else means `error`.
- **`strykerArguments(shard)`**: returns the comma-joined `--mutate` list and a `MUTATION_SLICE` string (`from-to`, or `''`).

## Relationships

- `cli.ts` is the caller. It does the reading and writing and uses this module's pure planning functions.
- `slice-ignorer.ts` provides the `LineSlice` type used for unit slices. The `MUTATION_SLICE` value produced here is the slice format that file handles.
- `merge.ts` consumes the `WavePlan` data. The plan carries the whole `scope` forward so the merge can tell which files finished.
- `waves.test.ts` unit-tests this module, and `merge.test.ts` covers the merge side.

## Notes

- A timed-out unit that is too small to split is retried as-is, via the error path, and it counts against `MAX_ERROR_RETRIES`.
- A shard with several units is only ever split into per-unit shards on timeout. Slices always travel alone, because `MUTATION_SLICE` applies to the whole run, so `strykerArguments` reads only the first unit's slice.
- `SHARD_LINES` is an estimate, not a guarantee. The doc comment notes heavier files will time out and be split, and that is by design.
- `packUnits` uses a hard cap, unlike the balanced bins in `sharding.ts`.
