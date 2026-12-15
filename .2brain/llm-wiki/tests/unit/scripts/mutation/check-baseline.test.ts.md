---
source: tests/unit/scripts/mutation/check-baseline.test.ts
source_sha256: b760804278b30a03614d77c08beac2fde842a5e9cbca23b522fceffccded2040
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:46:35.002526+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/check-baseline.test.ts

## Purpose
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
