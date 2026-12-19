---
source: tests/unit/scripts/mutation/check-baseline.test.ts
<<<<<<< HEAD
source_sha256: b760804278b30a03614d77c08beac2fde842a5e9cbca23b522fceffccded2040
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:46:35.002526+00:00
=======
generated_at: 2026-12-19T06:38:45.235262+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/check-baseline.test.ts

## Purpose
<<<<<<< HEAD
Tests the `new file` message printed by the mutation baseline check script (`check-baseline.ts` under `scripts/mutation`). It checks that a plain check does not claim to have recorded a file missing from the baseline, and that `--update` does record the file and says so. The tests run the real script as a subprocess in a scratch directory, so the repo is never modified.

## Key elements
- `root`: the repo root, resolved four levels up from `__dirname`. It is used to find the script under test and the repo's own `tsx` binary.
- `scratch` and the `afterEach` hook: collect the temporary directories and remove them after each test.
- `runCheck(...flags)`: a helper that does the following.
  - Creates a temp directory containing a mutation report with two fully killed files, an already-recorded one and a new, unrecorded one.
  - Also writes a baseline file that records only the first file at 100.
  - Spawns `tsx` on the check script with the given flags and that directory as `cwd`.
  - Returns the combined stdout and stderr as `output`, plus the baseline file contents after the run as `baseline`.
- `describe('check-baseline new-file line')` has two cases:
  - Plain check: the output does not contain `new file recorded`, and the baseline does not mention the new file.
  - `--update`: the output contains `new file recorded:` followed by the new file's path, and the baseline now contains that path.

## Relationships
- It exercises the check script end to end through its CLI. It has no graph dependencies.
- The script reads the report and baseline relative to the working directory, which is why the tests use a scratch `cwd`.

## Notes
- The tests assume Jest-style globals (`describe`, `it`, `expect`, `afterEach`) and do not import them.
- Spawning `tsx` makes these tests slower than pure unit tests.
- The assertions only check substrings of the output and baseline, not exit codes or the full output.
=======
Tests the "new file" message of the mutation baseline check script. A plain check must not claim it recorded a file that is missing from the baseline, and it must not write that file to the baseline. Only `--update` may claim and perform the recording. The tests run the real CLI in a throwaway directory, so the repo is not modified.

## Key elements
- `root`: the repo root, resolved from `__dirname` four levels up. It locates the script under test and the repo's own `tsx` binary.
- `scratch` and `afterEach`: track the temp directories created per case and delete them after each test.
- `runCheck(...flags)`: the test helper.
  - Creates a temp directory (`mutation-check-*`).
  - Writes a mutation report at `tmp/reports/mutation/mutation.json` inside it. The report lists two files, each with one `Killed` mutant: one the baseline knows and one it does not.
  - Writes a `mutation-baseline.json` that records only the known file at 100.
  - Runs the check script through `tsx` with the temp directory as `cwd`.
  - Returns the combined stdout and stderr as `output`, plus the baseline file contents as `baseline`.
- Test "does not claim a recording on a plain check, and writes nothing": with no flags, the output must not contain `new file recorded`, and the baseline must not contain the unrecorded file's name.
- Test "claims the recording under --update, and the file is in the baseline": with `--update`, the output must contain `new file recorded:` followed by the unrecorded file's name, and the baseline must contain that name.

## Relationships
No dependency-graph neighbors. It runs the check script as a subprocess, not by import, using the repo's `tsx` binary. It uses the global `afterEach`, `describe`, `it` and `expect`, so the test runner must provide them.

## Notes
- The script reads and writes paths relative to the working directory, so the test sets `cwd` rather than mocking anything.
- The file names in the fixture report and baseline are placeholders inside the scratch directory, not files in the repo.
- The assertions only check output substrings and baseline contents. They do not check the exit code.
>>>>>>> core
