---
source: scripts/mutation/ci/cli.ts
generated_at: 2026-12-14T10:26:14.368233+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/ci/cli.ts

## Purpose
The command-line entry point for the GitHub mutation-testing sweep. Each step in the `mutation.yml` and `mutation-wave.yml` workflows calls one subcommand here. The file only handles file I/O, argument parsing, and output. The planning and merging logic lives in the pure modules next to it (`waves.ts`, `merge.ts`). It is CI-only: `npm run mutation:full` does not use it and keeps its own `stryker.json` run.

## Key elements
- **Subcommands** (dispatched via the `commands` map, selected by `process.argv[2]`):
  - `config` (`writeConfig`): reads `stryker.json` and writes a derived Stryker config at `tmp/stryker.ci.json`. The output adds a slicing plugin (`./scripts/mutation/ci/slice-ignorer.ts`) to `appendPlugins` and `'ci-slice'` to `ignorers`, and changes nothing else.
  - `wave` (`planWave`): with `--wave=1` it calls `firstWave(scope())`. For later waves it calls `nextWave` with the `--previous` plan and the outcomes read from `--outcomes`. It writes the plan to `--out` and emits `shards` (a JSON array of names) and `count`.
  - `shard` (`showShard`): finds the named shard in a plan, calls `strykerArguments`, and emits `mutate` and `slice`.
  - `outcome` (`recordOutcome`): computes a status with `outcomeOf(exitCode, existsSync(REPORT_PATH))`. It writes `<out>/<name>.json` and emits `status`.
  - `merge`: reads all wave plans (sorted by wave) and the shard reports. It then runs `mergeReports` against the last plan's `scope` and writes a merged report, an HTML page and a markdown summary under `--out`. It emits `incomplete`.
- **Helpers**:
  - `option(name)` returns a required `--name=value` flag via `flagValue` and throws if it is missing.
  - `readJson` parses JSON and returns `unknown`, which callers cast.
  - `writeOut` creates the parent directory before writing.
  - `output` prints a `key=value` line.
  - `scope()` maps `mutableFiles()` to `{file, lines, physicalLines}`.
  - `readOutcomes` builds a `Map` of shard name to status.
  - `readFinished` pairs each shard's Stryker report with its plan entry.
- **Constants**: `CI_CONFIG_PATH`, `SLICE_PLUGIN`, `WEAKEST_SHOWN` (15 lowest-scoring files listed in the summary).

## Relationships
- `scripts/cli.ts`: provides `flagValue`, used by `option`.
- `scripts/mutation/baseline.ts`: provides `REPORT_PATH` (used to decide whether a shard produced a report) and `scoresFromReport` (used to rank the weakest files).
- `scripts/mutation/mutate-scope.ts`: provides `mutableFiles` and `lineCount` for the scope fed to the planner.
- `scripts/mutation/ci/waves.ts`: provides `firstWave`, `nextWave`, `outcomeOf`, `strykerArguments` and the `WavePlan` and `ShardOutcome` types.
- `scripts/mutation/ci/merge.ts`: provides `mergeReports`, `renderHtml`, `formatSummary` and the `ShardReport` and `StrykerReport` types.
- `tests/unit/scripts/mutation/ci/waves.test.ts` and `merge.test.ts` test those pure modules, not this CLI.

## Notes
- Output convention: `key=value` lines go to stdout so they can be appended to `$GITHUB_OUTPUT`. Human-readable logs, prefixed `[mutation-ci]`, go to stderr.
- An unknown or missing subcommand prints usage and exits with code 2. A missing required option throws.
- JSON files are cast without validation. This is deliberate, since they are written by this pipeline or by Stryker's JSON reporter.
- `merge` takes the HTML template from the first finished shard's report directory. It skips the HTML output if no shard finished.
- `readFinished` expects report directories named `shard-<name>`, and it silently skips directories with no matching plan entry or no report file.
- The subcommand runs at module load. Importing the file executes it, so it is not designed as a library.
