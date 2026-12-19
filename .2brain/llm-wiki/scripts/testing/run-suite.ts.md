---
source: scripts/testing/run-suite.ts
<<<<<<< HEAD
source_sha256: 5aacccc561846fd207e32c565a34bd5f137dac69545b9ee1e868a227fa8e01c0
context_sha256: 347039d05e95102eb8f9596019a8c99d2e5ef6b8307bd7fe88fd3a40f164829c
generated_at: 2026-12-15T06:01:41.569648+00:00
=======
source_sha256: 807297cb0b810053f125d08660c5d49283be1387afbbbca074da339bceaa439b
context_sha256: 30559829caeba0a85d9fbe6740f8dedcb7389d92969a7720b1bf85f25aa981b4
generated_at: 2026-12-19T06:08:59.006241+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/run-suite.ts

## Purpose
<<<<<<< HEAD
CLI wrapper that runs one test layer (`npm run test:integration` and similar) as sequential jest processes. It exists to bound memory on machines with little of it. Jest processes keep roughly 70 MB per file, so large layers hit Node's heap ceiling. The script limits workers and splits in-band layers into shards, so each process exits after N files.

## Key elements
- **Argument parsing**
  - `--unsharded` and `--keep-going` are runner flags, stripped from argv.
  - `splitSuiteNames` takes the leading arguments that are `SUITES` keys as suite names. Everything after the first non-key argument is passed through to jest.
  - An unknown first suite name prints an error and exits 2.
- **`workerFlags(workers, recycleLimitMb)`**
  - For 1 worker it returns `--runInBand`.
  - Otherwise it returns `--maxWorkers=N --workerIdleMemoryLimit=…MB`.
- **`recycleLimitFor(peakMb)`**
  - Returns `max(1024, peakMb)`, so a small peak can't make jest recycle a worker after nearly every file.
- **`--unsharded` path**
  - Joins the patterns of all named suites into one `spawnSync('npx', ['jest', …])` call with inherited stdio, then exits with jest's status. It is meant for coverage and the JSON report.
  - Workers are still bounded unless the caller passed `--runInBand` or `--maxWorkers`. The count comes from `workerCount` using the largest `workerPeakMb` among non-serialized suites, and it is 1 if every suite is serialized.
- **Sharded path**
  - Exactly one suite is allowed. More than one prints an error and exits 2.
  - `countTestFiles()` runs `jest <patterns> --listTests` and counts the listed lines that end in a test-file suffix. It returns 0 if the spawn failed.
  - Budget chain: `processBudgetMb` (from `JEST_PROCESS_BUDGET_MB` or free memory), then `shardTargetMb`, then `filesPerShard`.
  - `workers` is 1 for serialized suites. Otherwise it comes from `workerCount`, which honors the `JEST_WORKERS` override.
  - `inBand = suite.serialized || workers === 1`.
  - `memoryShards` comes from the `JEST_SHARDS` override, clamped to the file count. Otherwise only in-band layers are sharded, using `shardCount`. Parallel layers get 1.
  - `JEST_SHARD=<i>/<n>` (for CI matrix jobs) is parsed by `parseShardSelector`. `sliceShards` then picks which shards this process runs. Without it, every shard runs in order.
  - `plan` holds the total shard count and the shards this process runs. `shards` is the total.
  - `recycleLimitMb` is the worker recycle limit for parallel layers.
  - The `--max-old-space-size` computation for each spawned process is only partly visible. A parallel layer's workers each get a share of the budget, not the full target.

## Relationships
- `./machine-budget` supplies all the sizing and parsing helpers: `availableMemoryMb`, `clampShards`, `environmentKnob`, `filesPerShard`, `heapCapMb`, `parseShardSelector`, `processBudgetMb`, `shardCount`, `sliceShards`, `shardTargetMb` and `workerCount`.
- `./suites` supplies `SUITES`, the single home for test patterns. Each suite has `patterns`, `serialized` and `workerPeakMb`.
- `../modules-on-disk` supplies `REPO_ROOT`, used as the `cwd` for every spawned jest.
- `tests/unit/scripts/mutation/ci/merge.test.ts` is a graph neighbor. Nothing in the visible code shows how it interacts with this file.

## Notes
- The script runs at module load. It has no exports and calls `process.exit` directly.
- A single worker must be passed as `--runInBand`. A CLI `--maxWorkers=1` cannot unset the config's `workerIdleMemoryLimit`, and a 419-file unit run once reported nothing for 87 minutes under that setup.
- Test files are counted through jest's `--listTests`, not a glob. This respects `testPathIgnorePatterns`, which keeps `tests/replicas` out.
- `JEST_SHARDS` is clamped to the file count, because an empty shard makes jest exit non-zero.
- `--keep-going` is meant to let later shards run after a red one. The run still exits with the first failing code.
=======
CLI wrapper (`tsx`) that runs one test layer (e.g. `npm run test:integration`) as sequential jest processes. Its job is to bound memory on small machines. Jest's per-file retention (~70 MB per file) can exhaust Node's heap in a large layer, so the wrapper splits the layer into shards and caps workers and heap per process.

## Key elements
- **`unsharded` / `argumentsWithoutFlag`**: detect `--unsharded` and strip it from argv.
- **`splitSuiteNames`**: splits argv into leading suite names (keys of `SUITES`) and the jest passthrough arguments. The first argument that is not a suite key ends the suite names.
- **`workerFlags(workers, recycleLimitMb)`**: returns `--runInBand` when workers is 1. Otherwise it returns `--maxWorkers=N --workerIdleMemoryLimit=…MB`.
- **Shuffle flags**: every run passes `--randomize`. It adds `--seed=<commitSeed()>` unless the caller passed `--seed=`. The seed in use is logged as `[test] order …`.
- **Unsharded mode**: runs every named suite's patterns in one `spawnSync('npx', ['jest', …])` process with inherited stdio, then exits with jest's status. Workers are still bounded unless the caller passed `--runInBand` or `--maxWorkers`. This mode is meant for coverage and JSON-report runs.
- **Sharded mode** (exactly one suite):
  - `countTestFiles()` runs `jest --listTests` and counts the listed test files. It returns 0 if the spawn fails.
  - It computes `budgetMb`, `targetMb`, `perShard`, `workers`, `inBand`, `memoryShards`, `plan`, `shards` and `heapMb`.
  - `inBand` is true for a `serialized` suite or when workers is 1.
  - Only in-band layers are sharded by memory. Parallel layers get 1 shard, because worker recycling already handles their memory.
- **Exit codes**: exits 2 for an unknown suite name or for multiple suites without `--unsharded`.

## Relationships
- `./machine-budget`: supplies all budget math: `processBudgetMb`, `shardTargetMb`, `filesPerShard`, `workerCount`, `shardCount`, `clampShards`, `sliceShards`, `parseShardSelector`, `heapCapMb`, `availableMemoryMb`, `environmentKnob` and `RECYCLE_LIMIT_MB`.
- `./suites`: `SUITES` is the single home for each layer's `patterns`, `serialized` flag and `workerPeakMb`.
- `./order-seed`: `commitSeed()` provides the per-commit shuffle seed.
- `../modules-on-disk`: `REPO_ROOT` is used as the `cwd` for the spawned jest processes.
- `tests/unit/scripts/mutation/ci/merge.test.ts` is a graph neighbor, but no interaction is visible in the shown portion of this file.

## Notes
- Environment knobs: `JEST_PROCESS_BUDGET_MB`, `JEST_WORKERS`, `JEST_SHARDS` (clamped to the file count, since an empty shard makes jest exit non-zero), and `JEST_SHARD=<i>/<n>`. A CI matrix job sets `JEST_SHARD` to run only its slice, and it takes precedence over the memory-driven count.
- A layer narrowed to one worker must use `--runInBand`. A CLI `--maxWorkers=1` cannot override the config's recycle limit, and the header notes a 419-file unit run that reported nothing for 87 minutes.
- Heap cap: an in-band layer gets the whole shard target. Parallel workers each get a share of the full budget, so they don't jointly over-claim memory.
- Test counts come from jest's own `--listTests`, not a glob, so `testPathIgnorePatterns` (e.g. excluding `tests/replicas`) are respected.
- The module runs top-level on import; there is no exported API.
>>>>>>> core
