---
source: scripts/testing/machine-budget.ts
source_sha256: 96b56137aba9b03f01d09eddbdf5934257510070b10758fa6130f429f39fbdfc
context_sha256: ce3ef1d35334de26f645bb41aac90abe08de9ad6f7b9eec38c23cf736e79ccb5
generated_at: 2026-12-15T06:00:59.840052+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/machine-budget.ts

## Purpose
Single place that decides how hard the test runners may push the current machine. It sizes worker counts, per-process heap caps and shard counts from available memory (`MemAvailable`, via `process.availableMemory()`) and a caller-declared per-unit cost, rather than `os.totalmem()`. An explicit environment variable always overrides any heuristic here.

## Key elements
- `availableMemoryMb()` – memory a new workload can claim in MB (libuv's `process.availableMemory()`, which respects cgroup limits), capped at total RAM, minimum 1.
- `environmentKnob(name)` – reads a positive-integer sizing knob from `process.env`, falling back to `.env`. The `.env` file is parsed with `parseEnv` and never merged into `process.env`.
- `positiveInteger(value)` – parses a string into a positive integer, or returns `undefined` for unset, empty or invalid input.
- Constants:
  - `PROCESS_BASELINE_MB` (1100): cost of a jest process plus its in-process `mongod`.
  - `PER_FILE_RETENTION_MB` (70): memory each executed test file leaves behind.
  - `MIN_PROCESS_BUDGET_MB`: baseline plus one file's retention.
  - `MAX_SHARD_PEAK_MB` (8192): guard-rail ceiling on one shard.
  - A private `OS_RESERVE_MB` (2048) is subtracted before sizing.
- `processBudgetMb(override?)` – per-process budget: the override, or available memory minus the OS reserve, floored at `MIN_PROCESS_BUDGET_MB`.
- `shardTargetMb(budgetMb)` – the budget capped at `MAX_SHARD_PEAK_MB` and floored at the minimum.
- `filesPerShard(targetMb)` – how many test files one process may run, `(target − baseline) / per-file retention`, minimum 1.
- `shardCount(fileCount, perShard)` – sequential shards needed, between 1 and the file count.
- `clampShards(override, fileCount)` – clamps an explicit `JEST_SHARDS` to between 1 and the file count, so no shard is empty.
- `parseShardSelector(value)` – parses `JEST_SHARD=i/n` (1-based, `1 <= i <= n`) for CI matrix jobs.
- `sliceShards(selector, memoryShards, fileCount)` – splits a layer's memory-driven shards across matrix jobs. It returns the total shard count and the 1-based shard indices this job runs.
- `workerCount({ peakMb, cpuReserve, override })` – worker count bounded by both CPU (cores minus reserve) and RAM, minimum 1. An override wins outright.
- The file continues with a function that computes V8's old-space cap for a spawned jest process. Its documentation says the cap is divided across `workers`.

## Relationships
- `scripts/testing/run-suite.ts` and `scripts/mutation/stryker-run.ts` are the runners that consume these sizing functions.
- `tests/support/knobs.ts` is a neighbor, and it presumably deals with the same environment knobs.
- `tests/unit/scripts/testing/machine-budget.test.ts` is the unit test for this module.

## Notes
- `.env` is read once at module load and deliberately kept out of `process.env`. Merging it would put the app's real rate limits into the environment of every spawned jest, and the concurrency suites would get 429s.
- `PER_FILE_RETENTION_MB` is what makes sharding necessary. The documented measurement is 19 files peaking at 2407 MB RSS.
- `MAX_SHARD_PEAK_MB` is a guard rail, not a target. At 8 GB a shard fits about 101 files, so most layers run in one shard and `--shard` is not passed. Memory-constrained machines are expected to set `JEST_PROCESS_BUDGET_MB` explicitly.
- `JEST_SHARDS` is a count the wrapper loops over in one process. `JEST_SHARD=i/n` selects a single slice for one CI job.
- The measurement constants carry a "measured 2026-09-15" note, so re-measure them if the suite changes substantially.
