---
source: tests/unit/scripts/cli.test.ts
source_sha256: 878dd50a1aad1e65f453fcfd0668a37e17543e847d0858e7fd38497bcf3f9216
context_sha256: 3e329361d3f0c4b5be7e634db3ce9be5efc4b7f8ac1766f4d0dc9107669589aa
<<<<<<< HEAD
generated_at: 2026-12-15T06:44:46.535405+00:00
=======
generated_at: 2026-12-19T06:37:09.177999+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/cli.test.ts

## Purpose
<<<<<<< HEAD
Unit tests for the script command-line helpers in `scripts/cli.ts`, which read switches and values from `process.argv`. The tests pin down the intentionally lenient behavior: flags the script doesn't know (added by npm or by sibling scripts) must never cause an error.

## Key elements
- `originalArguments`: saves the runner's `process.argv` so it can be restored after each test.
- `startedWith(...rest)`: test helper that sets `process.argv` to `['node', <placeholder script name>, ...rest]`, simulating a script launched with those arguments. The script name is only a dummy value, not a real file.
- `afterEach`: restores `process.argv`.
- `describe('hasFlag')`: checks that:
  - a given switch returns true;
  - an absent switch returns false;
  - a switch is found among positionals and unknown flags such as `--unknown=1`;
  - a valued flag with a different name (`--only=shard-03`) is not mistaken for another switch (`force`).
- `describe('flagValue')`: checks that:
  - both `--flag value` and `--flag=value` forms are read (`--limit 2` gives `'2'`, `--limit=3` gives `'3'`);
  - an absent flag gives `undefined`.

## Relationships
- Imports `hasFlag` and `flagValue` from `scripts/cli.ts`, the only module under test. Flag names are passed without the leading `--`, for example `hasFlag('check')`.

## Notes
- The tests mutate the global `process.argv` and rely on `afterEach` to restore it. Any new case should set arguments through `startedWith`.
- `describe`, `it`, `expect` and `afterEach` are used without imports, so they come from the test runner's globals.
=======
Unit tests for the script command-line helpers in `scripts/cli.ts`. They check that `hasFlag` and `flagValue` read switches and values from the process arguments. They also pin down the module's lenient design: flags the script doesn't know about never cause a throw.

## Key elements
- `originalArguments`: the runner's `process.argv`, saved at module load.
- `startedWith(...rest)`: test helper that sets `process.argv` to `['node', <script name>, ...rest]`.
- `afterEach`: restores `process.argv` after each case.
- `describe('hasFlag')`:
  - true when the switch is given.
  - false when it is absent.
  - found among positionals and unknown flags (e.g. a positional argument followed by `--unknown=1 --dry-run`).
  - not confused by a valued flag of another name (`--only=shard-03` does not match `force`).
- `describe('flagValue')`:
  - reads both `--limit 2` and `--limit=3`.
  - returns `undefined` when the flag is absent.

## Relationships
- Imports `hasFlag` and `flagValue` from `scripts/cli.ts`, the only module under test, and exercises them by changing the arguments the process was started with.

## Notes
- The tests rely on global Jest-style `describe`, `it`, `expect` and `afterEach`, with no imports.
- Flag names are passed without the leading `--`, for example `hasFlag('check')`.
- Because `process.argv` is global state, each test must call `startedWith` and rely on the `afterEach` reset to avoid leaking between cases.
>>>>>>> core
