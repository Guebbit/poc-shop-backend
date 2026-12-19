---
source: tests/unit/scripts/audit/test-candidates.test.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:44:38.462694+00:00
=======
generated_at: 2026-12-19T06:36:51.737429+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/audit/test-candidates.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Unit tests for the ESLint flat config in `scripts/audit/test-honesty/eslint.candidates.config.ts`. That config flags tests whose assertions are all weak, which is the one cut the lint gate does not make. The tests lint small inline test snippets with the config and check which ones get flagged.

## Key elements
- `linter`: an ESLint `Linter` constructed with `configType: 'flat'`.
- `weakOnlyTests(code)`: runs `linter.verify` on a snippet with the candidates config, using a virtual filename (`sample.test.ts`) that is only a name passed to ESLint. It returns the number of messages with severity 1 (warnings), i.e. the count of weak-only tests.
- `describe('test-honesty candidates config')` has two `it.each` tables:
  - **Not flagged (count 0):**
    - a test mixing `toBeDefined()` with a real `toBe(1)`;
    - an async test with `rejects.toThrow('boom')` and `rejects.toEqual(e)`;
    - an async test with only `rejects.toEqual(e)`.
  - **Flagged (count 1):**
    - `it` with only `toBeDefined()`;
    - `test` with only `expect(() => f()).not.toThrow()`;
    - an async `it` with only `resolves.toBeTruthy()`.

## Relationships
- Imports the default export of `scripts/audit/test-honesty/eslint.candidates.config.ts` and runs it through ESLint's `Linter`. That config is the only code under test.

## Notes
- Only severity-1 messages count, so the config is expected to report candidates as warnings. Other messages, such as parse errors, are ignored.
- Both `it` and `test` call forms appear in the flagged cases.
- `rejects.toEqual` counts as a real assertion, while `not.toThrow`, `toBeDefined` and `resolves.toBeTruthy` count as weak.
>>>>>>> core
