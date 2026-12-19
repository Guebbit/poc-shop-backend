---
source: tests/unit/scripts/mutation/check-baseline.test.ts
generated_at: 2026-12-19T12:49:41.680867+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/check-baseline.test.ts

## Purpose
Tests the `new-file` output line of the `check-baseline` script (`scripts/mutation/check-baseline.ts`). They check that a plain check run does not claim to have recorded a file that isn't in the baseline, and that `--update` does record it and says so. The tests run the real CLI in a throwaway directory, so the repo is never modified.

## Key elements
- `root`: the repo root, resolved four levels up from `__dirname`. It locates the script under test and the repo's own `tsx` binary.
- `scratch` and the `afterEach` hook: track the temp directories the tests create and delete them after each case.
- `runCheck(...flags)`: the test harness. It does the following:
  - Creates a temp directory under the OS temp dir.
  - Writes a mutation report (`tmp/reports/mutation/mutation.json` inside the temp directory). The report has two entries, `src/old.ts` and `src/fresh.ts`, each with one `Killed` mutant.
  - Writes a baseline file (`mutation-baseline.json` inside the temp directory). The baseline records only `src/old.ts` at `100`.
  - Runs `check-baseline.ts` through `tsx` with `spawnSync`, using the temp directory as `cwd` and passing the given flags.
  - Returns `{ output, baseline }`, where `output` is stdout plus stderr and `baseline` is the baseline file's contents after the run.
- `describe('check-baseline new-file line')` has two cases:
  - A plain check must not print `new file recorded`, and `src/fresh.ts` must not appear in the baseline.
  - `--update` must print `new file recorded: src/fresh.ts`, and `src/fresh.ts` must appear in the baseline.

## Relationships
There are no graph neighbors. The file exercises the `check-baseline` script only by running it as a subprocess, not by importing it.

## Notes
- The script reads and writes paths relative to the working directory, so a fresh `cwd` per run keeps the tests isolated.
- The file names in the fixture (`src/old.ts`, `src/fresh.ts`) are made-up report keys inside the scratch directory, not files in the repo.
- The assertions are substring checks (`toContain` / `not.toContain`) on combined output and on the raw baseline text. They do not parse the JSON or check the exit code.
- `describe`, `it`, `expect` and `afterEach` are used as globals and are not imported.
