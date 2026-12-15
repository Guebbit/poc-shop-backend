---
source: scripts/mutation/baseline.ts
source_sha256: 9490c4e3968a9f6cfeaa6740240ffb8580117c21c241bb0223bac6e1f4440f5a
context_sha256: b9f292407593ab64b9c79bce1b392d9a9f2257d99beb1109c1a212a795dc2c9c
generated_at: 2026-12-14T10:25:55.346594+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/baseline.ts

## Purpose
Implements the per-file mutation-score ratchet. Stryker's thresholds are global, so a strong file can hide a weak one. This module reads Stryker's JSON report, computes a score per file, and compares those scores with a committed baseline JSON file. A file that drops below its baseline regresses, an improved file raises its baseline, and a new file is recorded at whatever it first measures. Nothing here lowers a baseline on its own. Lowering one is a human decision made in a commit.

## Key elements
- `REPORT_PATH` and `BASELINE_PATH`: the locations of the Stryker JSON report and the committed baseline file.
- `SCORE_TOLERANCE` (`1`): a measurement error bar, not slack. Whether a hanging mutant counts as a timeout or a survivor depends on machine load.
- Types:
  - `MutationBaseline`: `{ generatedAt, files }`, where `files` maps path to percentage.
  - `FileVerdict`: `'held' | 'improved' | 'regressed' | 'new' | 'removed'`.
  - `FileComparison`: a file's baseline, current score and verdict.
- `scoresFromReport(report)`: turns a Stryker report into per-file percentages rounded to two decimals.
  - `Killed` and `Timeout` count as killed.
  - `RuntimeError`, `CompileError` and `Ignored` are excluded from the denominator.
  - A file with no viable mutants scores 100.
- `readReport()`: reads the single report at `REPORT_PATH` and throws a helpful error if it is missing.
- `readReportsUnder(directory)`: recursively finds every `*mutation.json` under a directory and merges the scores. It is used for sharded sweeps, where each shard uploads its own report.
- `readBaseline()` / `writeBaseline()`: read the baseline (returns `undefined` if absent) and write it as 4-space-indented JSON with a trailing newline.
- `compareToBaseline(current, baseline?)`: returns a sorted per-file verdict list.
  - `new`: the file is not in the baseline.
  - `removed`: the file is not in the run.
  - `regressed`: `now < before - SCORE_TOLERANCE`.
  - `improved`: `now > before`.
  - `held`: anything else.
- `compareMerged(current, baseline?)`: the same comparison, but with `removed` entries filtered out. For partial, mid-sweep runs.
- `nextBaseline(current, baseline?)`: builds the baseline for a full run from `current`'s keys only, taking `max(before, score)` per file. Scores never go down.
- `mergeIntoBaseline(current, baseline?)`: for partial or merged runs. It keeps all existing entries and applies the same `max` rule only to the files that were measured.
- `missingFromReport(current, baseline?)`: lists the baseline files absent from a run. This guards against recording a partial run.
- `formatRegressions(comparisons)`: a human-readable summary of regressed files, showing baseline and current percentages. It returns an empty string when nothing regressed. The rest of the file is not visible here.

## Relationships
- Neighbors in `scripts/mutation/` (`check-baseline.ts`, `pull-report.ts`, `run-diff.ts`, `run-shards.ts`) are related to this file through the dependency graph. They presumably consume these helpers for checking, merging and recording, but this page does not show their code.
- `tests/unit/scripts/mutation/baseline.test.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` are the related unit tests.

## Notes
- **Partial runs:** recording a partial run with `nextBaseline` would silently drop every unmeasured file. Use `missingFromReport` to guard full updates and `mergeIntoBaseline` / `compareMerged` for sharded sweeps.
- **`removed` is reported, not an error.** A file leaving the `mutate` scope silently is how a weak file gets "fixed", so it is surfaced.
- **Regressions keep the old baseline.** The file stays failing until it is genuinely fixed, rather than being re-baselined by the next `--update`.
- **Paths:** `readReport`, `readBaseline` and `writeBaseline` resolve paths against `process.cwd()`.
- **Frontend copy:** the header says the frontend keeps its own copy of this module with the same shape.
