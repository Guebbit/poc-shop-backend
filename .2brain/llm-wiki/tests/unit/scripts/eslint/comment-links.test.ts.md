---
source: tests/unit/scripts/eslint/comment-links.test.ts
generated_at: 2026-12-19T12:48:44.886750+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/comment-links.test.ts

## Purpose
A liveness check for the local ESLint rule `comment-links`. It doesn't enumerate cases. False positives already show up when the rule runs over the repo's ~1,000 files during `npm run lint`. What lint can't show is a rule that has silently stopped matching anything, because that looks the same as a clean run. This test supplies one known-bad input so that failure mode is caught.

## Key elements
- `tester`: an ESLint `RuleTester` configured with `ecmaVersion: 'latest'` and `sourceType: 'module'`.
- `tester.run('comment-links', commentLinks as never, {...})`: runs the rule with:
  - `valid: []`, which is empty on purpose.
  - A single `invalid` case. Its code is a comment referencing a nonexistent file path under `src/infrastructure/adapters/` (`no-such-file.ts`) followed by `const a = 1;`. It expects exactly one error with `messageId: 'stale'`.

## Relationships
- Imports `commentLinks` from `scripts/eslint/comment-links.ts` and tests it. The test depends on that rule exposing a `stale` message ID and reporting comment references to files that don't exist.
- The rule is cast with `as never` to get past `RuleTester`'s type expectations.

## Notes
- The one-case design is deliberate (see the header comment). Don't add a case table here. Correctness against real code is covered by running the rule in `npm run lint`.
- The `stale` case relies on the referenced path not existing in the repo. Don't create a file at that path.
