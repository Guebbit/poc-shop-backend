---
source: tests/unit/scripts/audit/test-candidates.test.ts
generated_at: 2026-12-14T16:37:22.375004+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/audit/test-candidates.test.ts

## Purpose
Unit tests for the ESLint flat config at `scripts/audit/test-honesty/eslint.candidates.config.ts`. That config flags tests whose assertions are all weak, a cut the lint gate does not otherwise make. The tests lint small inline test snippets and check how many weak-only tests the config reports.

## Key elements
- `linter`: an ESLint `Linter` created with `configType: 'flat'`.
- `weakOnlyTests(code)`: lints `code` with the candidates config, using a placeholder filename of `sample.test.ts`. It returns the number of messages with severity `1` (warnings), i.e. the count of weak-only tests.
- `describe('test-honesty candidates config')` with two `it.each` tables:
  - **Left alone (expects 0):**
    - a test that mixes `toBeDefined()` with a real `toBe(1)`;
    - a test with `rejects.toThrow('boom')` plus `rejects.toEqual(e)`;
    - a test with only `rejects.toEqual(e)`.
  - **Listed (expects 1):**
    - `it` with only `toBeDefined()`;
    - `test` with only `expect(() => f()).not.toThrow()`;
    - `it` with only `resolves.toBeTruthy()`.

## Relationships
- Imports the default export of `scripts/audit/test-honesty/eslint.candidates.config.ts` (the config under test) and uses it as the config for the linter.

## Notes
- Only severity-1 messages are counted, so the config is expected to report candidates as warnings.
- In these samples, `rejects.toEqual` and `rejects.toThrow('boom')` count as real assertions. `toBeDefined`, `toBeTruthy`, `.not.toThrow()` and `resolves.toBeTruthy` count as weak.
- The samples use globals (`it`, `test`, `expect`) without imports. Only the lint result is checked, not whether the code runs.
