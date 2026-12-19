---
source: scripts/mutation/baseline.ts
generated_at: 2026-12-19T10:42:41.786065+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/baseline.ts

## Purpose
Implements the per-file mutation-score ratchet. Stryker's thresholds are global, so one strong file can hide a weak one. This module reads Stryker's JSON report, computes a score for each file, and compares those scores with a committed baseline file. A file that drops below its baseline fails. A file that improves has its baseline raised. A new file is recorded at whatever it first scores, including `0`. The module never lowers a baseline by itself. Lowering one is a human decision made in a commit.

## Key elements
- **`REPORT_PATH`**: the path where `stryker.json`'s JSON reporter writes its report (`tmp/reports/mutation/mutation.json`, a generated output path).
- **`BASELINE_PATH`**: the path of the committed ratchet file (`mutation-baseline.json`, at the repository root).
- **`SCORE_TOLERANCE`** (`1`): a measurement error bar, not slack. It absorbs the timeout-vs-survivor race that depends on machine load.
- **Types**:
  - `MutationBaseline` holds `generatedAt` and a `files` map of path to score.
  - `FileVerdict` is `held | improved | regressed | new | removed`.
  - `FileComparison` holds `file`, an optional `baseline`, an optional `current` and a `verdict`.
- **`scoresFromReport(report)`**: computes a per-file percentage rounded to two decimals.
  - `Killed` and `Timeout` count as killed.
  - `RuntimeError`, `CompileError` and `Ignored` are dropped from the denominator.
  - A file with no viable mutants scores `100`.
- **`readReport()`**: reads the single report at `REPORT_PATH`. It throws if the file is missing.
- **`readReportsUnder(dir)`**: recursively finds every `*mutation.json` under a directory and merges the scores. It is meant for sharded sweeps, where shards upload reports into separate artifact directories.
- **`readBaseline()` / `writeBaseline()`**: read the baseline, returning `undefined` if absent, and write it as 4-space-indented JSON with a trailing newline.
- **`compareToBaseline(current, baseline?)`**: gives a verdict for every file in the union of both sides, sorted.
  - `new`: the file has no baseline entry.
  - `removed`: the file is in the baseline but not in the current run.
  - `regressed`: `now < before - SCORE_TOLERANCE`.
  - `improved`: `now > before`.
  - `held`: anything else.
- **`compareMerged(current, baseline?)`**: the same as `compareToBaseline` but drops `removed` entries. It is used for partial, mid-sweep merged runs.
- **`nextBaseline(current, baseline?)`**: builds the baseline for a full run.
  - It rebuilds `files` from `current`'s keys only.
  - Each score is `max(previous, current)`, so scores only go up.
  - It stamps a new `generatedAt`.
- **`mergeIntoBaseline(current, baseline?)`**: the baseline to commit after a partial merge.
  - It keeps all existing entries.
  - It only touches the files that were measured, using the same max rule.
- **`missingFromReport(current, baseline?)`**: lists baseline files absent from a report. It guards against recording a partial run.
- **`formatRegressions(comparisons)`**: a human-readable summary of regressed files, with baseline and current percentages. It returns an empty string when nothing regressed. The rest of the function falls past the end of the provided content.

## Relationships
The graph lists these as neighbors. Which of its exports each one imports is not visible from this file.
- `check-baseline.ts`, `pull-report.ts`, `run-diff.ts` and `run-shards.ts` are related to it through the dependency graph. Their names fit the sharded-sweep and merge flow that `readReportsUnder`, `compareMerged` and `mergeIntoBaseline` serve.
- `tests/unit/scripts/mutation/baseline.test.ts` is the unit test for this module.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is also linked in the graph.
- The header says the frontend keeps its own copy with the same shape.

## Notes
- **Floating-point tolerance**: a regression is only flagged when the score falls *more than* `SCORE_TOLERANCE` below the baseline.
- **Asymmetric ratchet**: `nextBaseline` and `mergeIntoBaseline` keep the higher old value for a regressed file. The file therefore keeps failing until it is really fixed, and `--update` does not quietly re-baseline it.
- **Full vs partial runs**:
  - `nextBaseline` is only safe after a full run. A partial run would drop every unmeasured file from the baseline, so `missingFromReport` should gate recording.
  - Mid-sweep merges use `compareMerged` and `mergeIntoBaseline` instead.
- **Reporting `removed`**: a file that leaves the `mutate` scope is reported rather than ignored, but it is not an error. A silent exit is how a weak file gets "fixed".
- **Working directory**: the file I/O paths resolve against `process.cwd()`.
