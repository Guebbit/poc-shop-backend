---
source: scripts/testing/run-suite.ts
source_sha256: 807297cb0b810053f125d08660c5d49283be1387afbbbca074da339bceaa439b
context_sha256: 30559829caeba0a85d9fbe6740f8dedcb7389d92969a7720b1bf85f25aa981b4
generated_at: 2026-12-19T10:46:20.138076+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/run-suite.ts

## Purpose
A CLI wrapper (`tsx`) that runs one test layer (`npm run test:integration` and similar) as sequential jest processes instead of a bare `jest`. It exists to bound how much memory a layer holds at once on a low-memory machine. Jest processes keep roughly 70 MB per test file, so a large layer can hit Node's heap ceiling. The wrapper splits the layer into shards, so each process exits before that happens. It also caps the number of workers.

## Key elements
- **`unsharded` / `argumentsWithoutFlag`**: `--unsharded` is detected in argv and stripped before the remaining arguments are parsed.
- **`splitSuiteNames`**: takes the leading arguments that are keys of `SUITES` as suite names. Everything from the first non-suite argument onward is passed through to jest.
- **`workerFlags(workers, recycleLimitMb)`**: returns `--runInBand` when `workers === 1`. Otherwise it returns `--maxWorkers=N --workerIdleMemoryLimit=…MB`.
- **Shuffle flags**: every run passes `--randomize`. It adds `--seed=<commitSeed()>` unless the caller supplied `--seed=`. It logs `[test] order …`.
- **Unsharded branch**: runs all named suites' patterns in one `npx jest` process via `spawnSync` with inherited stdio, then exits with jest's status. Worker bounding is skipped if the caller passed `--runInBand` or `--maxWorkers`. If every named suite is serialized, it runs in band.
- **Sharded planning**:
  - `countTestFiles()` runs `jest --listTests` on the suite's patterns and counts the listed lines that end in the test-file suffix. It returns 0 if the spawn fails.
  - `budgetMb`, `targetMb`, `perShard`, `workers`, `inBand`, `memoryShards`, `plan`, `shards` and `heapMb` are module-level values derived from the machine budget.
  - Per-process `--max-old-space-size` is `heapMb`.

## Relationships
- **`./suites`**: supplies `SUITES`, which holds each layer's `patterns`, `serialized` flag and `workerPeakMb`. This is the single home for test patterns.
- **`./machine-budget`**: supplies all the memory and shard math, including `processBudgetMb`, `shardTargetMb`, `filesPerShard`, `shardCount`, `clampShards`, `sliceShards`, `parseShardSelector`, `workerCount`, `heapCapMb`, `environmentKnob` and `RECYCLE_LIMIT_MB`.
- **`./order-seed`**: `commitSeed()` provides the deterministic shuffle seed.
- **`../modules-on-disk`**: `REPO_ROOT` is the `cwd` for the spawned jest processes.
- **`tests/unit/scripts/mutation/ci/merge.test.ts`**: a graph neighbor. This part of the file shows no direct interaction with it.

## Notes
- Exit code 2 means a usage error: no known suite name, or more than one suite in sharded mode. Combining suites needs `--unsharded`.
- Only in-band layers are sharded. These are layers with `serialized` set, or layers narrowed to one worker. A parallel layer relies on `--workerIdleMemoryLimit` recycling instead. `JEST_SHARDS` can still force shards on a parallel layer, clamped to the file count.
- One worker means `--runInBand`, not `--maxWorkers=1`. The comments say the latter cannot unset the config's `workerIdleMemoryLimit`. A 419-file unit run reported nothing for 87 minutes in that state.
- Environment knobs: `JEST_PROCESS_BUDGET_MB`, `JEST_WORKERS`, `JEST_SHARDS`, and `JEST_SHARD=<i>/<n>`. `JEST_SHARD` is set by a CI matrix job. It fixes the slice count and takes precedence over the memory-driven count.
- For a parallel layer, each worker's heap cap is its share of the budget (`heapCapMb(budgetMb, workers)`). It is not the full target.
