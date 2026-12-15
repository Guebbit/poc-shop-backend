---
source: scripts/testing/run-suite.ts
generated_at: 2026-12-14T10:34:37.709769+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/run-suite.ts

## Purpose

A CLI wrapper (`#!/usr/bin/env tsx`) that runs one test layer (e.g. via `npm run test:integration`) as sequential jest processes. It exists to bound how much memory a layer holds at once on a low-memory machine, which no jest CLI flag does on its own. Jest keeps roughly 70 MB per test file in the process even though each file gets a fresh module registry, so a large layer can hit Node's heap ceiling. Restarting the process every N files stops that growth.

## Key elements

The script runs at top level and exports nothing.

- **CLI parsing**
  - `--unsharded` and `--keep-going` are read from `process.argv` and stripped.
  - `splitSuiteNames` takes the leading arguments that are keys of `SUITES` as suite names. Everything after the first non-suite argument is passed through to jest untouched.
  - If no suite name is found, the script exits with code 2.
- **`workerFlags(workers, recycleLimitMb)`**
  - Returns `--runInBand` when `workers === 1`.
  - Otherwise returns `--maxWorkers=N` and `--workerIdleMemoryLimit=…MB`.
- **`recycleLimitFor(workerPeakMb)`** returns `max(1024, peak)`. The floor stops jest from recycling a worker after nearly every file.
- **`--unsharded` mode**
  - Runs all named suites' patterns in one `spawnSync('npx', ['jest', …])` process with inherited stdio. It exits with that process's status.
  - Workers are still bounded unless the caller passed `--runInBand` or `--maxWorkers`.
  - The worker count comes from `workerCount` with `cpuReserve: 2` and the `JEST_WORKERS` override. The peak is the maximum `workerPeakMb` over the non-serialized suites. If every named suite is serialized, it runs in band.
  - This mode exists for coverage and the JSON report, which each need every pattern in one process.
- **Sharded mode** (the default) takes exactly one suite. Naming several without `--unsharded` exits with code 2.
  - `countTestFiles()` runs `jest --listTests` with the suite's patterns and counts the listed test files (lines ending in a `.test.ts` suffix). It returns 0 if the spawn failed. Asking jest rather than globbing keeps `testPathIgnorePatterns` (for example `tests/replicas`) honoured.
  - `budgetMb` comes from `processBudgetMb` and the `JEST_PROCESS_BUDGET_MB` knob. `targetMb` is that budget capped by `shardTargetMb`. `perShard` is `filesPerShard(targetMb)`.
  - `workers` is 1 for a serialized suite. Otherwise it comes from `workerCount`, with the `JEST_WORKERS` override.
  - `inBand = suite.serialized || workers === 1`. In-band runs pass `--runInBand` rather than `--maxWorkers=1`, because a recycle limit would otherwise block jest's implicit in-band path.
  - `memoryShards` is the number of sequential jest processes.
    - If `JEST_SHARDS` is set, it is clamped to the file count with `clampShards`.
    - Otherwise an in-band layer gets `shardCount(fileCount, perShard)`.
    - A parallel layer gets 1.
  - `JEST_SHARD=<i>/<n>` is parsed by `parseShardSelector`. It is intended for CI matrix jobs and fixes the slice count. `sliceShards` then picks which shards this process runs.
  - `plan` holds `total` and `mine`. `shards` is the total, and `--shard=k/shards` is passed when it is above 1.
  - `recycleLimitMb` is the recycle limit for a parallel layer's workers. It is unused in band.
  - `--keep-going` lets a red shard not stop the later ones. The run still exits with the first failing code.

## Relationships

- **`./machine-budget`** supplies the budget and sizing helpers this script imports: `availableMemoryMb`, `clampShards`, `environmentKnob`, `filesPerShard`, `heapCapMb`, `parseShardSelector`, `processBudgetMb`, `shardCount`, `sliceShards`, `shardTargetMb` and `workerCount`. All shard, worker and heap decisions come from these.
- **`./suites`** supplies `SUITES`, the single home for each layer's jest `patterns`, `serialized` flag and `workerPeakMb`. Its keys are also the valid suite names.
- **`../modules-on-disk`** supplies `REPO_ROOT`, used as the `cwd` for every spawned jest process.
- **`tests/unit/scripts/mutation/ci/merge.test.ts`** is listed as a graph neighbor. Nothing in the visible portion of this file references it.

## Notes

- A comment says `--max-old-space-size` is set per spawned process. An in-band layer gets the whole shard target. A parallel layer's workers each get only a share of the unclamped budget, so that together they don't exceed it. The code that applies this, and the shard-spawning loop, are not covered here.
- Sharding applies only to in-band layers. A parallel layer's workers are already recycled by `--workerIdleMemoryLimit`, so sharding it too would add `mongod` boot costs for no benefit.
- Comments cite a past case where a 419-file unit run left on one worker under a recycle ceiling reported nothing for 87 minutes. That is why `--runInBand` is passed explicitly.
- Doc comments refer to "WHY --unsharded" and "WHY IN BAND" sections of the module header. The header as written uses different headings ("`--unsharded`", "In band").
