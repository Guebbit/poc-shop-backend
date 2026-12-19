---
source: tests/unit/scripts/audit/test-candidates.test.ts
generated_at: 2026-12-19T12:46:56.595377+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/audit/test-candidates.test.ts

## Purpose
Unit tests for the ESLint flat config in `scripts/audit/test-honesty/eslint.candidates.config.ts`. That config flags tests whose assertions are all weak, which the audit's lint gate does not otherwise catch. The tests lint small inline test snippets and check how many tests get flagged.

## Key elements
- `linter`: an ESLint `Linter` created with `configType: 'flat'`. It runs ESLint programmatically.
- `weakOnlyTests(code)`: lints the snippet as a file named `sample.test.ts` (a virtual filename passed to ESLint, not a real file) with the candidates config. It returns the number of messages with severity `1` (warning). Each warning is one weak-only test.
- `describe('test-honesty candidates config')`: holds two `it.each` tables.
  - **Not flagged** (expects 0 warnings). Each snippet has at least one real assertion:
    - a weak `toBeDefined` mixed with a strong `toBe`;
    - `rejects.toThrow('boom')` together with `rejects.toEqual(e)`;
    - a lone `rejects.toEqual(e)`.
  - **Flagged** (expects exactly 1 warning). Each snippet has only weak assertions:
    - a lone `toBeDefined()`;
    - `not.toThrow()` inside a `test(...)` call;
    - `resolves.toBeTruthy()`.

## Relationships
- Imports the default export of `scripts/audit/test-honesty/eslint.candidates.config.ts` and uses it as the flat config when linting the snippets. That config is the only code under test.

## Notes
- A "candidate" is reported as a severity-1 (warning) message. The helper counts only those, so errors or other severities would not be counted.
- Coverage includes both `it` and `test`, sync and async tests, and the `rejects`, `resolves` and `not` modifiers.
- The test names embed the snippet (`%s`), so a failing case shows its source.
