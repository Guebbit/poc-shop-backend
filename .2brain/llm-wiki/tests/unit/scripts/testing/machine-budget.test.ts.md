---
source: tests/unit/scripts/testing/machine-budget.test.ts
source_sha256: 042e60028edfabf8119ac802be23dc6b5fb1a4552f9995fa864eebe29d7c4e1e
context_sha256: 6ebff9573c434fef88c0652f90b0462c06b488b9ff40d36bafb5bfbd90965086
generated_at: 2026-12-19T12:51:10.478613+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/testing/machine-budget.test.ts

## Purpose
Unit tests for the sizing arithmetic in `scripts/testing/machine-budget.ts`, which decides how much memory, how many shards and how many workers the `npm run test:*` suites may use. The tests assert both failure directions: too high a budget risks OOM kills mid-file, and too low a budget pays sharding overhead on a machine that doesn't need it.

## Key elements
Each `describe` block covers one exported function from `machine-budget.ts`:

- **`positiveInteger`** – parses a trimmed positive integer. Zero, negatives, decimals, blanks, words and `undefined` all give `undefined`.
- **`environmentKnob`** – reads a positive integer from `process.env`. Invalid values count as unset, so a zero worker count or zero-file shard can't produce a green run that tests nothing.
- **`availableMemoryMb`** – must be positive and no more than `os.totalmem()`.
- **`processBudgetMb`** – an explicit override wins outright. Otherwise the result is at least `MIN_PROCESS_BUDGET_MB`.
- **`shardTargetMb`** – caps a budget at `MAX_SHARD_PEAK_MB`, passes modest budgets through, and raises tiny budgets to `MIN_PROCESS_BUDGET_MB`.
- **`filesPerShard`** – spends the target minus `PROCESS_BASELINE_MB`, divided by `PER_FILE_RETENTION_MB`. It never returns less than 1.
- **`shardCount`** – the number of shards needed for a file count, capped at the file count. A count of 0 (jest's `--listTests` returned nothing) gives 1 shard.
- **`clampShards`** – clamps a `JEST_SHARDS` override to between 1 and the file count. An unknown file count (0) gives 1.
- **`parseShardSelector`** – parses a 1-based `i/n` selector. Malformed input returns `undefined`, so the whole layer runs.
- **`sliceShards`** – splits the memory-driven shards across `i/n` jobs. It returns `{ total, mine }`, runs every shard exactly once across the jobs, caps the total at the file count, and gives a job past that cap an empty `mine`.
- **`heapCapMb`** – divides the budget across concurrent processes, rounding down.
- **`workerCount`** – takes `peakMb`, `cpuReserve`, `budgetMb` and an optional `override`.
  - It budgets each worker at `workerFootprintMb(peakMb)`, not at the peak alone.
  - It clamps an override that would starve a worker, and warns about it.
  - It is bounded by CPU cores minus the reserve, and never returns less than 1.
- **"the two machines this all exists for"** – an end-to-end check using `INTEGRATION_FILES = 75`. A roomy machine (30,000 MB) runs the integration layer in one shard. A constrained machine (2600 MB) gets more than one shard.

## Relationships
- Imports the function and constant exports of `scripts/testing/machine-budget.ts`, the module under test.
- Uses `setProcessEnvironment` from `@tests/environment` (`tests/support/environment.ts`) to set `JEST_WORKERS_TEST_ONLY` in the `environmentKnob` tests.
- Uses `expectWarning` from `@tests/expect-warning` (`tests/support/expect-warning.ts`) to assert the `JEST_WORKERS=…` clamp warnings in the `workerCount` tests.

## Notes
- `availableMemoryMb`, `processBudgetMb()` (with no override) and the core-bound `workerCount` test depend on the real host (`os.totalmem()`, `os.cpus()`). They assert bounds, not exact values.
- The 2600 MB figure comes from a measured run. 19 files peaked at 2407 MB RSS and passed, while all 75 in one process hit Node's heap ceiling.
- `expectWarning` is called before the `workerCount` calls that are expected to warn.
