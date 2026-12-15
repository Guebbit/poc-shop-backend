---
source: tests/unit/scripts/mutation/baseline.test.ts
generated_at: 2026-12-15T06:46:23.860970+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/baseline.test.ts

## Purpose
Unit tests for `scripts/mutation/baseline.ts`, the per-file mutation-score ratchet used as a CI gate. The core invariant they pin is that improvements move the baseline up and regressions never move it down. The tests run against synthetic Stryker-shaped reports and temp directories, so no real mutation run is needed.

## Key elements
- **Fixture helpers**
  - `report(...[file, statuses][])` builds a Stryker-style report.
  - `scores(...)` builds a per-file score map.
  - `baselineOf(...)` builds a `MutationBaseline` with a fixed `generatedAt`.
  - All three take tuples rather than object literals, to avoid the naming-convention lint rule on path keys.
  - Constants `FILE`, `OTHER`, `NEWCOMER` and `GONE` name the paths used across the tests.
- **`scoresFromReport`**
  - The score is killed mutants as a percentage of viable mutants.
  - `Timeout` counts as killed.
  - `CompileError`, `RuntimeError` and `Ignored` are excluded from the denominator.
  - A file with no viable mutants scores 100.
  - An all-survived file scores 0 and is kept in the output.
  - Files are scored independently.
- **`compareToBaseline`**
  - Verdicts are `regressed`, `improved`, `held`, `new` and `removed`.
  - A drop within `SCORE_TOLERANCE` is not a regression.
  - With no baseline, every file is `new`.
- **`nextBaseline`** (the ratchet)
  - It records improvements and keeps the higher value on a regression.
  - It records new files, including a score of zero.
  - It drops files that are no longer mutated.
  - It is monotonic across repeated runs.
  - It stamps `generatedAt`.
- **`formatRegressions`**
  - It returns `''` when nothing regressed.
  - Otherwise the message names the file and both scores, formatted to two decimals (`90.00`, `40.00`).
  - It points to `tmp/reports/mutation/index.html` and mentions `mutation:check`.
- **`compareMerged`**
  - It grades a partial (sharded-sweep) run.
  - Baseline files that the run did not measure are not reported, so they are never marked `removed`.
  - It still detects regressions and `new` files.
- **`mergeIntoBaseline`**
  - It leaves files outside the round untouched.
  - It keeps the higher value on a regression.
  - It records new files.
  - It stamps `generatedAt`.
- **`readReportsUnder`**
  - It finds every Stryker report file named `mutation.json` under a directory tree, such as `shard-00/mutation` and `shard-01/mutation`, and merges their scores.
  - Its test creates those files in `mkdtempSync` temp directories, cleaned up in `afterEach`.
- **`missingFromReport`**: a "partial-run guard" `describe` block. Its comments say a `stryker run --mutate` of one file yields a report with only that file, which must not be recorded as the whole baseline. The rest of that block is not shown here.

## Relationships
- Imports `SCORE_TOLERANCE`, `compareToBaseline`, `compareMerged`, `missingFromReport`, `formatRegressions`, `mergeIntoBaseline`, `nextBaseline`, `readReportsUnder`, `scoresFromReport` and the `MutationBaseline` type from `scripts/mutation/baseline.ts`. This is the only module under test.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is a graph neighbor. This file does not import it or show any interaction with it.

## Notes
- The fixtures' comments explain the reasoning behind several rules. The tolerance is a measurement error bar for the timeout/survivor race, not slack. Files that leave the mutate scope are reported rather than ignored, because dropping a weak file out of scope is a way to "fix" it.
- Only `compareToBaseline`, run against a full run, may call a file `removed`. The merge-based paths never do.
