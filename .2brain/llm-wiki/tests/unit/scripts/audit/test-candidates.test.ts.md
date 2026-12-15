---
source: tests/unit/scripts/audit/test-candidates.test.ts
generated_at: 2026-12-15T06:44:38.462694+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/audit/test-candidates.test.ts

## Purpose
Unit tests for the ESLint flat config in `scripts/audit/test-honesty/eslint.candidates.config.ts`. That config flags tests whose assertions are all weak, which is the one cut the lint gate doesn't make. The tests lint small inline test snippets to check that the config flags only tests with no real assertion.

## Key elements
- `linter`: an ESLint `Linter` created with `configType: 'flat'`.
- `weakOnlyTests(code)`: lints a snippet under the virtual filename `sample.test.ts` (a name passed to the linter, not a file on disk) with the candidates config. It returns the number of messages with severity `1` (warnings), which is the count of weak-only tests.
- Test group "leaves a test with a real assertion alone": expects 0 warnings for snippets that:
  - mix `toBeDefined()` with `expect(a.id).toBe(1)`;
  - use `rejects.toThrow('boom')` together with `rejects.toEqual(e)`;
  - use `rejects.toEqual(e)` alone.
- Test group "lists a test whose only assertion is weak": expects exactly 1 warning for snippets that:
  - use only `toBeDefined()`;
  - use only `.not.toThrow()`, inside `test(...)` rather than `it(...)`;
  - use only `resolves.toBeTruthy()`.

## Relationships
- Imports the default export of `scripts/audit/test-honesty/eslint.candidates.config.ts` and runs it through ESLint's programmatic `Linter`. That config is the only code under test.
- The tests assume the config reports weak-only tests as warnings (severity 1). A test with at least one strong assertion produces none.

## Notes
- A test counts as "real" if it has at least one strong assertion. In these samples that includes `.toBe`, `.rejects.toThrow('boom')` and `.rejects.toEqual`.
- `.toBeDefined`, `.not.toThrow()` and `.resolves.toBeTruthy` count as weak.
- Both `it` and `test` are exercised.
- The snippets are inline strings and never run. They are only parsed and linted.
