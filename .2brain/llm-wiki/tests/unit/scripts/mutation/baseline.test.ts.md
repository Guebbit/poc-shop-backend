---
source: tests/unit/scripts/mutation/baseline.test.ts
generated_at: 2026-12-14T16:46:25.012083+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/baseline.test.ts

## Purpose
Unit tests for `scripts/mutation/baseline.ts`, the per-file mutation-score ratchet used as a gate. The tests pin its central asymmetry: improvements move the baseline up, regressions never move it down. They run against synthetic Stryker-shaped reports (and temp directories) so no real mutation run is needed.

## Key elements
- **Fixture helpers**
  - `report(...[file, statuses][])` builds a Stryker-shaped report.
  - `scores(...)` builds per-file score maps.
  - `baselineOf(...)` builds a `MutationBaseline` with a fixed `generatedAt`.
  - Fixtures use tuples rather than object literals, to avoid tripping the naming-convention lint rule on path keys.
  - Constants: `FILE`, `OTHER`, `NEWCOMER` (in run, not in baseline), `GONE` (in baseline, not in run).
- **`scoresFromReport`**
  - Score is killed as a percentage of viable mutants.
  - `Timeout` counts as killed.
  - Non-viable statuses (`CompileError`, `RuntimeError`, `Ignored`) are excluded from the denominator.
  - A file with no viable mutants scores 100.
  - An all-survived file scores an explicit 0.
  - Files are scored independently.
- **`compareToBaseline`**
  - Verdicts: `regressed`, `improved`, `held`, `new`, `removed`.
  - A drop within `SCORE_TOLERANCE` is not a regression.
  - With no baseline, every file is `new`.
- **`nextBaseline`**
  - Records improvements and new files, including 0.
  - Keeps the higher value on regression.
  - Drops files no longer mutated.
  - Is monotonic across repeated runs.
  - Stamps `generatedAt` with a parseable timestamp.
- **`formatRegressions`**
  - Returns `''` when nothing regressed.
  - Otherwise names the file and both scores formatted to two decimals (`90.00`, `40.00`).
  - Mentions `tmp/reports/mutation/index.html` and `mutation:check`.
- **`compareMerged`**
  - Grades a partial (sharded) round.
  - Baseline files not measured this round are not reported as `removed`.
  - It still detects regressions and `new` files.
- **`mergeIntoBaseline`**
  - Leaves files outside the round untouched.
  - Keeps the higher value on regression.
  - Records new files.
  - Stamps `generatedAt`.
- **`readReportsUnder`**
  - Finds the Stryker report files named `mutation.json` anywhere under a directory (for example `shard-00/mutation`, `shard-01/mutation`). These are generated shard artifacts written by the test itself, not files in the repository.
  - Merges them into a single score map.
  - Uses a temp dir created in `beforeEach` and removed in `afterEach`.
- **`missingFromReport`** (partial-run guard)
  - Imported and tested in a `describe` block.
  - The comment explains the guard: a report from a single-file `stryker run --mutate` must not be recorded as a whole baseline.
  - The test bodies are not shown here.

## Relationships
- Imports `SCORE_TOLERANCE`, `compareToBaseline`, `compareMerged`, `missingFromReport`, `formatRegressions`, `mergeIntoBaseline`, `nextBaseline`, `readReportsUnder`, `scoresFromReport` and the `MutationBaseline` type from `scripts/mutation/baseline.ts`, the module under test.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is a graph neighbor. Nothing in this file's visible content references it, so the link is only that both test the mutation tooling.

## Notes
- The `removed` verdict is only meaningful behind a full run. Partial or sharded rounds must use `compareMerged` and `mergeIntoBaseline`, not `compareToBaseline` and `nextBaseline`.
- `SCORE_TOLERANCE` is described in the tests as a measurement error bar for the timeout/survivor race, not slack.
- The "KEEPS the higher value" cases (in both `nextBaseline` and `mergeIntoBaseline`) are the key guard against `--update` laundering regressions.
