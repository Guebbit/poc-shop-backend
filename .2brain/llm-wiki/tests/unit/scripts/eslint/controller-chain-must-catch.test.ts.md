---
source: tests/unit/scripts/eslint/controller-chain-must-catch.test.ts
source_sha256: a482af28e35c8444680f117e11481dbba0290886e8cf5b7518841ef4c87c344c
context_sha256: c9ccf6439afca7ee1a045d9cf62c0cb13529ba73a46ca4af5d8ddd1b4e3a063a
generated_at: 2026-12-14T16:44:23.309038+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/controller-chain-must-catch.test.ts

## Purpose
Unit test that confirms the custom ESLint rule `controller-chain-must-catch` still fires. It carries one known-bad input and no case table. The header comment points to `comment-links.test.ts` for the reasoning behind this pattern across the four rule tests.

## Key elements
- `tester`: a `RuleTester` from `eslint`, configured with `ecmaVersion: 'latest'` and `sourceType: 'module'`.
- `tester.run('controller-chain-must-catch', controllerChainMustCatch as never, {...})`: runs the rule with an empty `valid` list and one `invalid` case.
- The invalid case is an exported arrow handler `getThings` that calls `service.list().then(...)` with no `.catch`. It expects a single error with `messageId: 'missing'`.

## Relationships
- Imports `controllerChainMustCatch` from `scripts/eslint/controller-chain-must-catch.ts`, the rule under test. The test depends on that rule exposing a `missing` message ID.

## Notes
- `valid` is intentionally empty, so the test only proves the rule reports the bug. It does not check for false positives.
- The rule is cast `as never` to bypass type incompatibility between the rule's type and `RuleTester`'s expected type.
