---
source: scripts/testing/machine-budget.ts
generated_at: 2026-12-14T10:33:14.615277+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/machine-budget.ts

## Purpose
Single place that decides how hard the test runners may push the current machine. It reads available memory (`MemAvailable` via `process.availableMemory()`, not `os.totalmem()`) plus a caller-declared per-unit cost, and produces worker counts, per-process heap caps and shard counts. An explicit environment variable always beats any heuristic here.

## Key elements
- `availableMemoryMb()` — memory a new workload can claim, in MB. It uses `process.availableMemory()` (cgroup-aware) and is clamped to between 1 MB and the machine's total.
- `environmentKnob(name)` — reads a sizing knob as a positive integer. The real environment wins over `.env`; the result is `undefined` when unset, empty or invalid.
- `positiveInteger(value)` — the parser behind `environmentKnob`.
- `.env` reading (internal) — parsed once at module load with `parseEnv`, so `.env` is never merged into the process environment.
- `PROCESS_BASELINE_MB` (1100) — cost of one jest process before it runs a test file (runner plus in-process `mongod`).
- `PER_FILE_RETENTION_MB` (70) — memory each executed test file leaves behind in a non-recycling jest process. This is what makes sharding necessary.
- `MIN_PROCESS_BUDGET_MB` — floor for the per-process budget (baseline plus one file's retention).
- `MAX_SHARD_PEAK_MB` (8192) — guard-rail ceiling on one shard process. It is not a target.
- `processBudgetMb(override?)` — per-process spending limit: the override, or available memory minus a 2048 MB OS reserve, floored at the minimum.
- `shardTargetMb(budgetMb)` — the budget capped by `MAX_SHARD_PEAK_MB`, floored at the minimum.
- `filesPerShard(targetMb)` — how many test files one jest process may run (at least 1).
- `shardCount(fileCount, perShard)` — sequential shards needed for a layer, between 1 and the file count.
- `clampShards(override, fileCount)` — clamps an explicit `JEST_SHARDS` to the file count so no shard is empty. An empty shard exits non-zero.
- `parseShardSelector(value)` — parses `JEST_SHARD=<i>/<n>` (1-based) for CI matrix jobs. It returns `undefined` unless the value is valid.
- `sliceShards(selector, memoryShards, fileCount)` — splits a layer's memory-driven shards across matrix jobs. It returns the total shard count and the 1-based shard numbers this job runs (every `count`-th one starting at `index`).
- `workerCount({ peakMb, cpuReserve, override })` — worker pool size, the minimum of the CPU cap and the RAM cap (after the OS reserve), and at least 1. An override wins.
- The file continues past this excerpt. It also has a V8 old-space cap helper for spawned jest processes, which takes a `workers` divisor. Its details are not shown here.

## Relationships
- `scripts/testing/run-suite.ts` and `scripts/mutation/stryker-run.ts` are graph neighbors. This module's comments describe it as what "the test runners" consult for sizing, and its doc says the script hands its environment to every jest it spawns. The call sites themselves are not visible here.
- `tests/support/knobs.ts` is a graph neighbor. The excerpt shows no direct reference to it.
- `tests/unit/scripts/testing/machine-budget.test.ts` is the unit test for this module.

## Notes
- `.env` is read with `parseEnv`, deliberately not `process.loadEnvFile()`. Merging it would put the app's real rate limits in the spawned jest environment before the test setup (`tests/support/setup-environment.ts`) can raise them, and concurrency suites would get 429s.
- The in-process `mongod` counted in `PROCESS_BASELINE_MB` is started by `tests/support/global-setup.ts`.
- The memory constants were measured on 2026-09-15. Over 19 files, a run peaked at 2407 MB RSS.
- `MAX_SHARD_PEAK_MB` is high enough (about 101 files at 8 GB) that machines with headroom run a layer in one shard with no `--shard`. Memory-constrained machines are expected to set `JEST_PROCESS_BUDGET_MB` explicitly.
- `JEST_SHARDS` (a count looped over within one process) is distinct from `JEST_SHARD=i/n` (one slice per CI job).
- A `fileCount <= 0` input clamps to a single shard rather than dividing by zero.
- A `.env` file is optional, and a missing one is the normal case in CI.
- Background on the sizing mechanisms is in `docs/build/weak-machines.md`, referenced from the file's doc comments.
