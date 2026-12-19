---
source: tests/unit/scripts/eslint/comment-links.test.ts
<<<<<<< HEAD
source_sha256: 82d3635703e1c2f71343170dd09bdac0b9f24bf681105c9873ad4c848b0ab0a5
context_sha256: e4e5ada7bb8de4d47f4734357a19a8101cf313e185c732c39081afcb15fc4319
generated_at: 2026-12-14T16:44:19.636664+00:00
=======
generated_at: 2026-12-19T06:38:05.617708+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/comment-links.test.ts

## Purpose
<<<<<<< HEAD
A liveness check for the local ESLint rule `scripts/eslint/comment-links`. False positives already show up when `npm run lint` runs the rule across the repo's roughly 1,000 files. A rule that has silently stopped matching anything looks the same as a clean run. This test supplies one known-bad input to tell those two cases apart. It is deliberately not an exhaustive case table.

## Key elements
- `tester`: an ESLint `RuleTester` configured with `ecmaVersion: 'latest'` and `sourceType: 'module'`.
- `tester.run('comment-links', commentLinks as never, ...)`: runs the rule with an empty `valid` list and a single `invalid` case.
- The invalid case is a comment that references a nonexistent path under `src/infrastructure/adapters/`, followed by `const a = 1;`. It must report exactly one error with `messageId: 'stale'`.

## Relationships
- Imports `commentLinks` from `scripts/eslint/comment-links.ts`, the rule under test. The test depends on that rule exposing a `stale` message ID and flagging comment references to nonexistent file paths.

## Notes
- `valid` is intentionally empty. Do not add exhaustive cases here, because the repo-wide lint run covers false positives.
- The rule is cast `as never` to bypass type mismatches between the rule's type and `RuleTester`'s expected rule type.
- The invalid case relies on the referenced path in its comment staying nonexistent.
=======
A liveness check for the local ESLint rule `comment-links`. It doesn't enumerate cases. The rule already runs over the repo's roughly 1,000 files on every `npm run lint`, so false positives show up there. A rule that has silently stopped matching anything looks like a clean lint run, and this test catches that case. It does so with one known-bad input.

## Key elements
- `tester`: an ESLint `RuleTester` configured with `ecmaVersion: 'latest'` and `sourceType: 'module'`.
- `tester.run('comment-links', commentLinks as never, {...})`: runs the rule with no `valid` cases and one `invalid` case.
- The invalid case is a comment, `// Built by src/infrastructure/adapters/no-such-file.ts.`, followed by `const a = 1;`. It references a nonexistent file path and must report exactly one error with `messageId: 'stale'`.

## Relationships
- Imports `commentLinks` from `scripts/eslint/comment-links.ts` and exercises it directly. It is the only dependency.
- The `as never` cast bypasses type checking between the rule's type and the `RuleTester` signature.

## Notes
- `valid` is intentionally empty. The file's header says the exhaustive case table was removed on purpose.
- Add new cases here only for liveness. Rely on `npm run lint` over the repo to find false positives.
- The test relies on the path referenced in the comment not existing. If a file with that name were created, the test would fail.
>>>>>>> core
