---
source: scripts/testing/machine-budget.ts
source_sha256: 2fb7404022d1aa6047e49d6ffc47fa416b4653d15942aa38f7e158ad0bae3270
context_sha256: ce3ef1d35334de26f645bb41aac90abe08de9ad6f7b9eec38c23cf736e79ccb5
generated_at: 2026-12-19T10:45:50.261036+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/machine-budget.ts

## Purpose
Single place that decides how hard the test runners may push the current machine. It reads available memory (`MemAvailable`, not `os.totalmem()`) plus caller-declared per-unit costs, and produces worker counts, per-process heap caps and shard counts. An explicit environment variable always wins over the heuristics, with one exception: `JEST_WORKERS` is clamped to what the memory budget can feed.

## Key elements
- `availableMemoryMb()` – MB a new workload can claim, from `process.availableMemory()` (cgroup-aware), capped at total RAM, minimum 1.
- `environmentKnob(name)` – reads a positive-integer sizing knob from `process.env` first, then from `.env`.
- `positiveInteger(value)` – parses a trimmed string to a positive integer, or `undefined`.
- Constants:
  - `PROCESS_BASELINE_MB` (1100) – cost of a jest process plus in-process `mongod` before any test runs.
  - `PER_FILE_RETENTION_MB` (70) – memory each executed test file leaves behind.
  - `MIN_PROCESS_BUDGET_MB` – baseline plus one file's retention.
  - `MAX_SHARD_PEAK_MB` (8192) – guard rail on per-shard size.
  - `RECYCLE_LIMIT_MB` (1024) – value for jest's `--workerIdleMemoryLimit`.
  - A private `OS_RESERVE_MB` (2048) is subtracted first.
- `processBudgetMb(override?)` – per-process budget: the override, or available memory minus the OS reserve, floored at the minimum.
- `shardTargetMb(budgetMb)` – budget capped by `MAX_SHARD_PEAK_MB` and floored at the minimum.
- `filesPerShard(targetMb)` – files one jest process may run, at least 1.
- `shardCount(fileCount, perShard)` – shards a layer needs, between 1 and the file count.
- `clampShards(override, fileCount)` – clamps a `JEST_SHARDS` override to the file count so no shard is empty.
- `parseShardSelector(value)` – parses `JEST_SHARD=i/n` (1-based, `1 <= i <= n`) into `{ index, count }`, or `undefined`.
- `sliceShards(selector, memoryShards, fileCount)` – splits a layer's memory-driven shards across CI matrix jobs. It returns the total shard count and the 1-based shard numbers this job runs.
- `workerFootprintMb(peakMb)` – per-worker budget: `RECYCLE_LIMIT_MB` plus the measured cold peak.
- Worker-count function (documented as bounded by cores and memory, with options `peakMb`, `cpuReserve`, `budgetMb`, `override`) – its definition is not shown in the provided content.

## Relationships
- `tests/unit/scripts/testing/machine-budget.test.ts` is the unit test for these helpers.
- `scripts/testing/run-suite.ts` and `scripts/mutation/stryker-run.ts` are neighbors in the dependency graph. They are the test and mutation runners this budget is documented as sizing.
- `tests/support/knobs.ts` is a neighbor, and presumably relates to the same environment knobs.

## Notes
- `.env` is read once at module load with `parseEnv` and never merged into `process.env`. Merging would leak the app's real rate limits into spawned jest processes and make concurrency suites get 429s.
- `MAX_SHARD_PEAK_MB` is a guard rail, not a target. At about 8 GB a layer normally runs in one shard, so `--shard` is not passed. Memory-constrained machines are expected to set `JEST_PROCESS_BUDGET_MB` explicitly.
- `JEST_SHARDS` (a count looped over in one process) differs from `JEST_SHARD=i/n` (one slice per CI job).
- The retention constants were measured on 2026-09-15 on a 19-file shard of the integration layer. The 70 MB per file is what makes sharding necessary.
