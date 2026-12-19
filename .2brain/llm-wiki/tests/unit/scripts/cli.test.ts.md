---
source: tests/unit/scripts/cli.test.ts
source_sha256: 878dd50a1aad1e65f453fcfd0668a37e17543e847d0858e7fd38497bcf3f9216
context_sha256: 3e329361d3f0c4b5be7e634db3ce9be5efc4b7f8ac1766f4d0dc9107669589aa
generated_at: 2026-12-19T12:47:04.710107+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/cli.test.ts

## Purpose
Unit tests for the script command-line helpers in `scripts/cli.ts`. These helpers read switches and values from `process.argv`. The tests check that parsing is lenient: flags a script doesn't know about, such as ones added by npm or by a sibling script, must not cause errors.

## Key elements
- `originalArguments`: holds the runner's `process.argv`, which `afterEach` restores after every case.
- `startedWith(...rest)`: test helper that sets `process.argv` to `['node', <script name>, ...rest]`, simulating a script launch.
- `describe('hasFlag')`: covers these cases:
  - It returns true when the switch is present.
  - It returns false when the switch is absent.
  - It finds the switch among positionals and unknown flags (a positional argument, `--unknown=1`, `--dry-run`).
  - It does not treat a valued flag with a different name (`--only=shard-03`) as the switch `force`.
- `describe('flagValue')`: covers these cases:
  - It reads both `--flag value` and `--flag=value`.
  - It returns `undefined` when the flag is absent.

## Relationships
- Imports `hasFlag` and `flagValue` from `scripts/cli.ts` (`../../../scripts/cli`) and tests them directly. Nothing else is imported or mocked.

## Notes
- The tests change the global `process.argv` and rely on the `afterEach` restore. Any new case should set arguments through `startedWith`.
- Flag names are passed without the leading `--` (e.g. `hasFlag('check')`).
- `describe`, `it`, `expect` and `afterEach` are used without imports, so they come from the test runner's globals.
