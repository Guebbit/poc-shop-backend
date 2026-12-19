---
source: scripts/mutation/baseline.ts
<<<<<<< HEAD
source_sha256: 9490c4e3968a9f6cfeaa6740240ffb8580117c21c241bb0223bac6e1f4440f5a
context_sha256: b9f292407593ab64b9c79bce1b392d9a9f2257d99beb1109c1a212a795dc2c9c
generated_at: 2026-12-14T10:25:55.346594+00:00
=======
generated_at: 2026-12-19T06:05:24.144066+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/baseline.ts

## Purpose
<<<<<<< HEAD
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
=======
Implements the per-file mutation ratchet. Stryker's thresholds are global, so a strong file can hide a weak one. This module records each file's mutation score from a real run and compares later runs against it. A file that drops below its baseline fails. A file that improves has its baseline raised. A new file is recorded at whatever it first scores, including `0`. Nothing in this module lowers a baseline automatically.

## Key elements
- `REPORT_PATH` (`tmp/reports/mutation/mutation.json`): where Stryker's JSON reporter writes its report.
- `BASELINE_PATH` (`mutation-baseline.json`): the committed baseline.
- `SCORE_TOLERANCE` (`1`): a small error bar for the timeout/survivor race that depends on machine load. It is not meant as slack for real weakening.
- `MutationBaseline`, `FileComparison` and `FileVerdict`: the types. A verdict is one of `held`, `improved`, `regressed`, `new` or `removed`.
- `scoresFromReport(report)`: computes a per-file percentage rounded to two decimals.
  - `Killed` and `Timeout` count as killed.
  - `RuntimeError`, `CompileError` and `Ignored` are excluded from the denominator.
  - A file with no viable mutants scores 100.
- `readReport()`: reads the single report at `REPORT_PATH` and throws if it is missing.
- `readReportsUnder(directory)`: recursively finds every report whose name ends in `mutation.json` under a directory and merges their scores. It is used for sharded sweeps, where shards partition the scope so keys don't collide.
- `readBaseline()` / `writeBaseline()`: read the baseline, or return `undefined` if absent, and write it as 4-space-indented JSON with a trailing newline.
- `compareToBaseline(current, baseline?)`: produces a sorted `FileComparison[]` over the union of files. It marks a file `regressed` only when `now < before - SCORE_TOLERANCE`.
- `compareMerged(...)`: the same comparison with `removed` entries filtered out. This is for partial, mid-sweep runs.
- `mergeIntoBaseline(current, baseline?)`: keeps every existing entry and only updates the files that were measured, taking the max of old and new scores.
- `missingFromReport(current, baseline?)`: lists baseline files absent from a report, sorted. It guards against recording a partial run.
- `nextBaseline(current, baseline?)`: rebuilds `files` from `current`'s keys only, taking the max of old and new scores, so scores only move up. It also sets `generatedAt`.
- `formatRegressions(comparisons)`: builds a human-readable summary of regressed files, or an empty string if none regressed. The rest of its implementation is not shown in the provided content.

## Relationships
The neighbor files are the other pieces of the mutation tooling and its tests. Their own contents are not shown here, so how each uses this module is not documented in this page.
- `check-baseline.ts`, `pull-report.ts`, `run-diff.ts` and `run-shards.ts` are scripts in the same `scripts/mutation` directory.
- `tests/unit/scripts/mutation/baseline.test.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` are unit tests that exercise it.

## Notes
- Use `nextBaseline` only with a report that covers the whole scope. It drops baseline files missing from `current`, so check `missingFromReport` before recording. A partial run, such as `--mutate` on one file, would otherwise erase the ratchet's memory.
- `mergeIntoBaseline` is the safe choice for mid-sweep merges, because it keeps unmeasured entries.
- `removed` is reported deliberately. A file silently leaving the `mutate` scope would otherwise be a way to "fix" a weak file.
- A regression keeps the old, higher baseline, so the file keeps failing until it is genuinely fixed.
- The frontend keeps its own copy of this ratchet with the same shape.
>>>>>>> core
