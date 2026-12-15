---
source: tests/unit/scripts/mutation/ci/merge.test.ts
source_sha256: 85ad82cec925229c11af3262dcc3caf4bf1f8998cd7c92a1fd74abefe5ba8d16
context_sha256: 67f855314c6efbae1f7c998c0bdb2b9faeeddf8f388510a12b6e48523f9fe4fb
generated_at: 2026-12-14T16:46:49.680604+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/ci/merge.test.ts

## Purpose
Unit tests for `scripts/mutation/ci/merge.ts`, which folds the Stryker reports from a GitHub mutation sweep's shards into a single report. Fixtures are small hand-built Stryker reports. A sliced file's report holds every mutant, and the mutants belonging to other slices are marked `Ignored` with the slice ignorer's reason.

## Key elements
- **Fixture helpers**
  - `FILE` and `SCOPE`: a single 40-line fixture file (the path is a placeholder used only inside the tests).
  - `slice(from, to)`, `shard(name, ...units)`, `mutant(...)`, `report(...)`, `reportOf(...)`: build slices, shards, mutants and reports.
  - `halves()`: the fixture file split at line 20, one report per half. Both halves number their tests `'0'`, but they are different tests.
  - `mutantsOf` and `testName`: read back merged results.
- **`incompleteFiles`**: a file is complete when a whole-file unit covers it, or when its slices cover it in any order. A gap, or no shard at all, flags the file.
- **`mergeReports`**:
  - Takes each mutant once, from the slice that ran it.
  - Keeps the first result when an edge node was run by both neighbouring slices.
  - Re-keys test ids that collide across reports.
  - Omits files that are incomplete, including files where every slice skipped a mutant even though the plan says they finished.
  - Drops the first shard's `config`.
- **`overlayReport`**:
  - Files the partial run measured come from the partial report. All other files come from the whole report.
  - Each mutant's `coveredBy` stays pointing at its own test even when both reports use id `0`.
  - Mutant ids are made unique.
- **`renderHtml`**: swaps the report into Stryker's HTML template at the `app.report = …` line and escapes `</script>` as `"<"+"/script>"`. It throws, with an error matching `app.report`, if the template lacks that line.
- **`tally` and `formatSummary`**:
  - The score ignores `Ignored` mutants and counts `Timeout` as killed. The test expects 50 for 2 killed or timed out out of 4 scored.
  - The summary lists unmeasured files under "No finished shard produced a score".

## Relationships
- Tests every export imported from `scripts/mutation/ci/merge.ts`: `incompleteFiles`, `mergeReports`, `overlayReport`, `renderHtml`, `tally`, `formatSummary`, plus the `ShardReport` and `StrykerReport` types.
- Imports `SLICE_IGNORE_REASON` from `scripts/mutation/ci/slice-ignorer.ts` so fixtures mark out-of-slice mutants the way the real ignorer does.
- Imports the `CiShard`, `ScopeFile` and `Unit` types from `scripts/mutation/ci/waves.ts` to model the plan. Its sibling `waves.test.ts` covers that module.

## Notes
- Mutant status `'Ignored'` automatically gets a `statusReason` of the slice-ignore reason in the `mutant` helper.
- The "score the way the ratchet does" test name refers to the score convention used elsewhere in the mutation tooling. This file does not show where.
