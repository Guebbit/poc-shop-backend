---
source: tests/unit/scripts/cli.test.ts
generated_at: 2026-12-14T16:37:43.025582+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/cli.test.ts

## Purpose
Unit tests for the script command-line helpers in `scripts/cli.ts`, which read switches and values from the process arguments. The tests pin down the lenient parsing contract: unknown flags (such as ones added by npm or by sibling scripts) must never cause an error.

## Key elements
- `originalArguments`: saves the runner's `process.argv` so it can be restored after each test.
- `startedWith(...rest)`: test helper that sets `process.argv` to `['node', 'script.ts', ...rest]`, simulating a script launched with those arguments. The `script.ts` entry is just a placeholder name.
- `afterEach` hook: restores `process.argv`.
- `describe('hasFlag')`: checks that a bare switch is detected, that a missing switch returns false, and that the switch is found among positionals and unknown flags (a positional argument, `--unknown=1` and `--dry-run`). It also checks that a valued flag with a different name (`--only=shard-03`) is not mistaken for `force`.
- `describe('flagValue')`: checks that both `--flag value` and `--flag=value` forms are read, and that an absent flag gives `undefined`.

## Relationships
- Imports `hasFlag` and `flagValue` from `scripts/cli.ts`, the only module under test. The tests call them directly and use no mocks.

## Notes
- Because the tests mutate the global `process.argv`, they depend on the `afterEach` restore to avoid leaking state into other tests.
- Flag names are passed without the leading dashes (`'check'`, not `'--check'`).
