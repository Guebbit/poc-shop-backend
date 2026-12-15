---
source: tests/unit/scripts/eslint/no-persistence-imports.test.ts
source_sha256: 766cabb31bb0d8a94af223d767a75d891098018edcb303f514f00b74fdc4ab15
context_sha256: 40aa82ff2e82790444bc32a1ae25f37694d85d46ffce6152fce295a9fda73efa
generated_at: 2026-12-14T16:45:02.629331+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/no-persistence-imports.test.ts

## Purpose
Unit test for the custom ESLint rule `noPersistenceImports`. It confirms the rule still fires on a known-bad input: an import through a barrel (`@modules/users`) whose only giveaway is the imported binding name. Per the header comment, it follows the convention in `comment-links.test.ts`: each of the four rule tests carries one known-bad input and no case table.

## Key elements
- `tester`: an ESLint `RuleTester` configured with `ecmaVersion: 'latest'` and `sourceType: 'module'`.
- `STRICT`: rule options `[{ bindings: ['Repository', 'Model'], paths: true }]`, which turn on both the binding check and the path check.
- `tester.run('no-persistence-imports', ...)`: runs the rule with an empty `valid` list and one `invalid` case.
- The invalid case: `import { userRepository } from '@modules/users';` with `STRICT` options. It expects exactly one error with `messageId: 'binding'`.

## Relationships
- Imports `noPersistenceImports` from `scripts/eslint/no-persistence-imports.ts` and tests it. The rule is cast with `as never` to satisfy `RuleTester`'s typing.

## Notes
- `valid` is intentionally empty. The test only guards against the rule going silent, not against false positives.
- The specifier `@modules/users` doesn't match any path restriction, so only the binding-name match can produce the `binding` error.
