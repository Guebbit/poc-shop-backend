---
source: scripts/mutation/ci/cli.ts
<<<<<<< HEAD
source_sha256: 947e7ffbae93d6f96ba82b2e9a0a6198bc32463a0420010422f1bd756fea1e8d
context_sha256: d3d6e7da227bb4077b39715da5777c488f41ef9be4a4cecfb67316020f2c3011
generated_at: 2026-12-15T05:59:13.943950+00:00
=======
generated_at: 2026-12-19T06:05:40.606697+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/ci/cli.ts

## Purpose
<<<<<<< HEAD
The command line for the GitHub mutation-testing sweep. Each step in `mutation.yml` and `mutation-wave.yml` calls one subcommand. This file only handles argument parsing, file I/O and wiring. The planning and merging logic lives in the pure modules `waves.ts` and `merge.ts`. It is CI-only, and `npm run mutation:full` doesn't use it. `key=value` lines go to stdout so they can be appended to `$GITHUB_OUTPUT`. Human-readable logs go to stderr.

## Key elements
Run it as `cli.ts <subcommand> [--options]`.

- `commands` maps subcommand names to handlers. The entry point looks up `process.argv[2]`. If it is unknown or missing, it prints usage and exits with code 2.
- `config` (`writeConfig`) reads `stryker.json` and writes a derived CI config to the `CI_CONFIG_PATH` constant, under `tmp/`. The written file is the base config plus the `./scripts/mutation/ci/slice-ignorer.ts` plugin in `appendPlugins` and `'ci-slice'` in `ignorers`.
- `wave` (`planWave`) plans a wave and writes it to `--out`. Wave 1 uses `firstWave(scope())`. Later waves use `nextWave(previousPlan, outcomes)`. It emits `shards` (a JSON array of names) and `count`.
- `shard` (`showShard`) finds `--name` in the `--plan` file. It then calls `strykerArguments` and emits `mutate` and `slice`. It throws if the shard isn't in the plan.
- `outcome` (`recordOutcome`) turns `--exit` plus whether `REPORT_PATH` exists into a status via `outcomeOf`. It writes `<out>/<name>.json` and emits `status`.
- `merge` reads all wave plans and finished shard reports and combines them with `mergeReports`. It writes the merged Stryker JSON report, `index.html` and a markdown summary to `--out`. The summary lists the `WEAKEST_SHOWN` (15) lowest-scoring files. It emits `incomplete`.
- Helpers:
  - `option` returns a required `--name=value` flag via `flagValue` and throws if it is absent.
  - `readJson` and `writeOut` do file I/O. `writeOut` creates the parent directory first.
  - `output` prints a `key=value` line.
  - `scope` builds the planner input from `mutableFiles()`, with `lines` from `lineCount` and `physicalLines` from a raw newline split.
  - `readOutcomes` loads the outcome JSON files into a `Map` of name to status.
  - `readFinished` pairs each `shard-*` report directory's Stryker report with its plan entry, in sorted order.

## Relationships
- `scripts/cli.ts` provides `flagValue`, which `option` uses for all argument parsing.
- `scripts/mutation/baseline.ts` provides `REPORT_PATH`, which `outcome` checks, and `scoresFromReport`, which `merge` uses to find the weakest files.
- `scripts/mutation/mutate-scope.ts` provides `mutableFiles` and `lineCount`, which build the real scope for wave 1.
- `scripts/mutation/ci/waves.ts` provides `firstWave`, `nextWave`, `outcomeOf`, `strykerArguments` and the `WavePlan` and `ShardOutcome` types.
- `scripts/mutation/ci/merge.ts` provides `mergeReports`, `renderHtml`, `formatSummary` and the `ShardReport` and `StrykerReport` types.
- `tests/unit/scripts/mutation/ci/merge.test.ts` and `waves.test.ts` test the pure modules behind this CLI. They don't exercise the CLI itself.

## Notes
- JSON files are cast to their types without validation. They are written either by this pipeline or by Stryker's JSON reporter, so their shape is trusted.
- `merge` reuses the `index.html` from the first finished shard as the template for the merged page. It skips writing `index.html` if no shard finished.
- `merge` expects reports under `<reports>/shard-<name>/`, each holding Stryker's JSON report. Shards without a matching plan entry or a report file are silently skipped.
- It runs `command()` at module top level, so importing the file runs a subcommand or exits.
- The generated CI config sits under `tmp/`, so it is gitignored and outside Stryker's sandbox copy. It is regenerated every job and never committed.
=======
The command-line entry point for the GitHub mutation-testing sweep. Each step in `mutation.yml` and `mutation-wave.yml` calls one subcommand. This file only handles argument parsing, file I/O and wiring. The planning and merging logic lives in `waves.ts` and `merge.ts`. `key=value` lines go to stdout for `>> "$GITHUB_OUTPUT"`, and human-readable logs go to stderr. It is CI-only and is not used by `npm run mutation:full`, which keeps its own `stryker.json` run.

## Key elements
Subcommands, dispatched through the `commands` map from `process.argv[2]`:
- `config` (`writeConfig`): reads `stryker.json` and writes a derived config to `tmp/stryker.ci.json`, a path built at runtime. It appends the `./scripts/mutation/ci/slice-ignorer.ts` plugin and the `ci-slice` ignorer, and changes nothing else.
- `wave` (`planWave`): with `--wave=1` it calls `firstWave(scope())`. Otherwise it calls `nextWave` with the `--previous` plan and the outcomes read from `--outcomes`. It writes the plan to `--out` and emits `shards` (a JSON array of names) and `count`.
- `shard` (`showShard`): finds the named shard in a plan, calls `strykerArguments`, and emits `mutate` and `slice`. It throws if the shard isn't in the plan.
- `outcome` (`recordOutcome`): computes `outcomeOf(exit code, whether REPORT_PATH exists)`. It writes `<out>/<name>.json` and emits `status`.
- `merge`: reads all wave plans (sorted by wave) and the per-shard Stryker reports. It calls `mergeReports(finished, lastPlan.scope)` and writes a merged JSON report, an HTML page and a markdown summary under `--out`. It emits `incomplete`. The summary lists the 15 lowest-scoring files (`WEAKEST_SHOWN`).

Helpers:
- `option(name)`: reads a required `--name=value` flag via `flagValue` and throws if it is missing.
- `readJson` and `writeOut`: JSON reading, and file writing that creates the parent directory first.
- `output`: prints a `key=value` line.
- `scope()`: maps `mutableFiles()` to `{file, lines, physicalLines}`.
- `readOutcomes`: loads outcome files into a `Map<name, ShardOutcome>`.
- `readFinished`: pairs each shard's report with its plan entry, in name order.

## Relationships
- `scripts/cli.ts`: supplies `flagValue` for flag parsing.
- `scripts/mutation/baseline.ts`: supplies `REPORT_PATH` (used to decide whether a shard produced a report) and `scoresFromReport` (used for the weakest-files list).
- `scripts/mutation/mutate-scope.ts`: supplies `mutableFiles` and `lineCount`, which feed the first-wave planner.
- `scripts/mutation/ci/waves.ts`: supplies `firstWave`, `nextWave`, `outcomeOf`, `strykerArguments` and the `WavePlan` and `ShardOutcome` types.
- `scripts/mutation/ci/merge.ts`: supplies `mergeReports`, `renderHtml`, `formatSummary` and the `ShardReport` and `StrykerReport` types.

## Notes
- Exit code 2 and a usage message on stderr for an unknown or missing subcommand. The subcommand runs at module load, with no exported API.
- JSON files are cast rather than validated. They are written by this pipeline or by Stryker's JSON reporter.
- `merge` takes its HTML template from the first finished shard's `shard-<name>/index.html`. Report directories are expected to be named `shard-<name>`. It throws if no wave plans exist, and it skips the HTML if no shards finished.
- Missing report or outcome directories are treated as empty.
- The generated config goes under `tmp/` so it is gitignored and outside Stryker's sandbox copy.
>>>>>>> core
