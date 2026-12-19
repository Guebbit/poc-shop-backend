---
source: tests/unit/scripts/mutation/baseline.test.ts
source_sha256: ac57cd9f2af6689da132cdf17eb28614c207b4f091d2d522a34081dc2a782769
context_sha256: 6ea5b75deeef46604c4d2b84e94f0f9a0892de240be9672964aabe5f084f46ee
generated_at: 2026-12-19T12:49:30.421190+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/baseline.test.ts

## Purpose
Unit tests for `scripts/mutation/baseline.ts`, the per-file mutation-score ratchet used as a gate. The tests pin its core asymmetry: improvements move the baseline up, regressions never move it down. They run against synthetic Stryker-shaped reports (and temp directories) so the logic can be verified without a real, long mutation run.

## Key elements
- **Fixture helpers**
  - `report(...[file, statuses][])` builds a Stryker-style report.
  - `scores(...)` builds a per-file score map.
  - `baselineOf(...)` builds a `MutationBaseline` with a fixed `generatedAt`.
  - Fixtures use tuples instead of object literals because file-path keys would trip the naming-convention lint rule.
  - Shared path constants: `FILE`, `OTHER`, `NEWCOMER` (in the run but not the baseline), `GONE` (in the baseline but not the run).
- **`scoresFromReport` tests**
  - Score is killed mutants as a percentage of viable ones.
  - `Timeout` counts as killed.
  - Non-viable statuses (`CompileError`, `RuntimeError`, `Ignored`) are excluded from the denominator.
  - A file with no viable mutants scores 100.
  - An all-survived file scores 0 and is still listed.
  - Files are scored independently.
- **`compareToBaseline` tests**
  - Verdicts are `regressed`, `improved`, `held`, `new` and `removed`.
  - A drop within `SCORE_TOLERANCE` is not a regression.
  - With no baseline, every file is `new`.
- **`nextBaseline` tests (the ratchet)**
  - Improvements are recorded.
  - A regressed file keeps the higher baseline value.
  - New files are recorded at their first score, including 0.
  - Files no longer mutated are dropped.
  - Repeated runs are monotonic.
  - `generatedAt` is a parseable timestamp.
- **`formatRegressions` tests**
  - Returns an empty string when nothing regressed.
  - Otherwise the message names the file and both scores formatted as `90.00` and `40.00`.
  - It points to `tmp/reports/mutation/index.html` and mentions `mutation:check`.
- **`compareMerged` tests**
  - Grades a partial (sharded-sweep) run.
  - Baseline files not measured this round are not reported, so nothing is called `removed`.
  - Regressions and `new` files are still detected.
- **`mergeIntoBaseline` tests**
  - Files outside the round are left untouched.
  - Regressions keep the higher value.
  - New files are recorded.
  - `generatedAt` is stamped.
- **`readReportsUnder` test**
  - Creates temp shard directories, each containing a Stryker JSON report file.
  - Checks that every such report found anywhere under the directory is merged into one score map.
- **`missingFromReport` tests**
  - A `describe` block guards against partial runs, such as `stryker run --mutate` on a single file, being recorded as a full baseline.
  - Its cases are beyond the visible part of the file.

## Relationships
- Imports `SCORE_TOLERANCE`, `compareToBaseline`, `compareMerged`, `missingFromReport`, `formatRegressions`, `mergeIntoBaseline`, `nextBaseline`, `readReportsUnder`, `scoresFromReport` and the `MutationBaseline` type from `scripts/mutation/baseline.ts`. That module is the only code under test.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is a graph neighbor, but this file has no visible import or call into it.

## Notes
- The tolerance is described as a measurement error bar for the timeout/survivor race, not as slack.
- The test comments say the `--update` path (`nextBaseline`) may call a file `removed` only behind a full run. Partial rounds go through `compareMerged` and `mergeIntoBaseline`.
- The `readReportsUnder` tests create and remove a temp directory with `mkdtempSync` and `rmSync` in `beforeEach` and `afterEach`.
