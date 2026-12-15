---
source: tests/unit/scripts/eslint/no-hardcoded-user-text.test.ts
source_sha256: 6fbac88050a076403aa80fd071f3a40a1bbfd6ba11c92ad38514332f4dc57f8f
context_sha256: 69739d7e2ba55d0c7d8a0655122296b7814ec7e6d26f3422ae2aa1654953c367
generated_at: 2026-12-14T16:44:58.508930+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/no-hardcoded-user-text.test.ts

## Purpose
Unit test for the custom ESLint rule `no-hardcoded-user-text`. It checks that the rule still reports a known-bad snippet: a hardcoded user-facing string passed to `rejectResponse`. The header comment says the file follows a convention where each of the four rule tests carries one known-bad input and no case table.

## Key elements
- `tester`: an ESLint `RuleTester` configured with `ecmaVersion: 'latest'` and `sourceType: 'module'`.
- `tester.run('no-hardcoded-user-text', noHardcodedUserText as never, {...})`: runs the rule with an empty `valid` list and a single `invalid` case.
- Invalid case: `rejectResponse(response, 404, ['Product not found']);` is expected to produce exactly one error with `messageId: 'literal'`.

## Relationships
- Imports `noHardcodedUserText` from `scripts/eslint/no-hardcoded-user-text.ts` and runs it through `RuleTester`. The import is cast `as never` to bypass type checking between the rule's type and `RuleTester`'s expected type.

## Notes
- `valid` is intentionally empty, so this test does not check that compliant code passes.
- The test asserts only the `messageId` (`literal`), not the message text, location, or error count beyond the single entry.
