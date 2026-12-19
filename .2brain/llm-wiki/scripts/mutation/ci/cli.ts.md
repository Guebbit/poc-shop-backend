---
source: scripts/mutation/ci/cli.ts
source_sha256: 947e7ffbae93d6f96ba82b2e9a0a6198bc32463a0420010422f1bd756fea1e8d
context_sha256: d3d6e7da227bb4077b39715da5777c488f41ef9be4a4cecfb67316020f2c3011
generated_at: 2026-12-19T10:43:00.198267+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/ci/cli.ts

## Purpose
The command line for the GitHub mutation-testing sweep. Each step in `mutation.yml` and `mutation-wave.yml` calls one subcommand. This file only does argument parsing, file I/O and logging. The planning and merging logic lives in the pure modules `waves.ts` and `merge.ts`. It is CI-only: `npm run mutation:full` doesn't use it and keeps its own `stryker.json` run.

## Key elements
- **Subcommand table (`commands`)**: maps `config`, `wave`, `shard`, `outcome` and `merge` to handlers. The file runs as a `tsx` script. If `process.argv[2]` is missing or unknown, it prints usage to stderr and exits with code 2.
- **`writeConfig`** (`config`): reads `stryker.json` and writes a derived CI config under `tmp/`. The written file adds the `./scripts/mutation/ci/slice-ignorer.ts` plugin to `appendPlugins` and `ci-slice` to `ignorers`. Nothing else changes.
- **`planWave`** (`wave`): with `--wave=1` it calls `firstWave(scope())`. Otherwise it calls `nextWave` on the `--previous` plan and the outcomes read from `--outcomes`. It writes the plan to `--out` and prints `shards` (a JSON array of names) and `count`.
- **`showShard`** (`shard`): finds the named shard in a plan, calls `strykerArguments`, and prints `mutate` and `slice`. It throws if the shard isn't in the plan.
- **`recordOutcome`** (`outcome`): derives a status with `outcomeOf(exitCode, existsSync(REPORT_PATH))`. It writes `<out>/<name>.json` and prints `status`.
- **`merge`** (`merge`): reads all wave plans and the per-shard Stryker JSON reports, then calls `mergeReports(finished, last.scope)`. Under `--out` it writes the merged JSON report, an `index.html` (from the first shard's HTML template via `renderHtml`) and a markdown summary (via `formatSummary`). The summary lists the 15 lowest-scoring files (`WEAKEST_SHOWN`). It prints `incomplete`, the count of files not measured. It throws if there are no plans.
- **Helpers**: `option(name)` reads a required `--name=value` flag through `flagValue` and throws if it's missing. `readJson` is an untyped parse that callers cast. `writeOut` creates the parent directory before writing. `output` prints a `key=value` line. `scope()` builds the planner input from `mutableFiles()`. `readOutcomes` and `readFinished` load outcome files and shard reports.

## Relationships
- **`../baseline`** (`scripts/mutation/baseline.ts`): provides `REPORT_PATH` (used to detect whether a shard produced a report) and `scoresFromReport` (used to rank the weakest files).
- **`../mutate-scope`**: provides `mutableFiles` and `lineCount`, which feed the wave planner.
- **`./waves`**: provides `firstWave`, `nextWave`, `outcomeOf`, `strykerArguments`, and the `WavePlan` and `ShardOutcome` types.
- **`./merge`**: provides `mergeReports`, `renderHtml`, `formatSummary`, and the `ShardReport` and `StrykerReport` types.
- **`../../cli`** (`scripts/cli.ts`): provides `flagValue`.
- **Tests**: `merge.test.ts` and `waves.test.ts` cover the pure modules this file wires together, not the CLI itself.

## Notes
- **stdout vs stderr**: stdout carries only `key=value` lines meant for `>> "$GITHUB_OUTPUT"`. All human-readable logging goes to stderr, so don't add stdout logging.
- **Casting JSON**: JSON files are cast to their types without validation. This is deliberate, because the pipeline or Stryker wrote them.
- **Generated config**: the CI config under `tmp/` is regenerated each job and is gitignored. Because it derives from `stryker.json`, CI measures with the same settings as a local run.
- **Shard directories**: `readFinished` expects report directories named `shard-<name>`. It silently skips directories with no matching plan entry or no report file.
- **HTML template**: `merge` takes its HTML template from the first finished shard's `index.html`.
- **Exit code**: an unknown subcommand exits with code 2, a usage error. Other failures are thrown errors.
