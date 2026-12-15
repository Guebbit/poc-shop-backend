---
source: tests/cross-cutting/permission-conditions-stay-null-free.test.ts
source_sha256: 3c63fc53eaf52e99c71a8f05e71ec25dfc8f2e94daf860a7c9936f7470dda9aa
context_sha256: 2289283f1a79b8ec52986deae1396bb8617ac6445ecf3f24171cfcb88db07981
generated_at: 2026-12-14T15:27:18.125743+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/permission-conditions-stay-null-free.test.ts

## Purpose
A Jest-style cross-cutting test that guards the permission rules declared in `PERMISSION_RULES`. Session answers carry every rule's conditions, and the never-null response check exempts exactly one null there: `deletedAt: null`. If a rule put any other null, or an `$exists`-style operator, into its conditions, it would reach the wire. This test makes such a rule fail here first.

## Key elements
- `entriesDeep(value, path)`: recursively flattens a condition object into `[dottedPath, value]` pairs. Nested keys are included, with their parent keys joined by dots. Non-objects and `null` yield no entries.
- `conditions`: every rule's flattened conditions, each tagged as `{ id, path, value }` with the rule's `id`.
- Canary test: asserts that `conditions` is non-empty, so the other checks can't pass vacuously.
- Null test: asserts that no entry has a `null` value unless its path is exactly `deletedAt` (top-level).
- `$exists` test: asserts that no path matches `$exists` as a whole key segment (`/(?:^|\.)\$exists$/`).

## Relationships
- Imports `PERMISSION_RULES` from `@kernel/permissions` (`src/kernel/permissions.ts`). It reads each rule's `id` and `conditions`, and nothing else.

## Notes
- Failures list the offending entries, including the rule `id` and the path, because the tests compare the stray list to `[]`.
- Only a top-level `deletedAt: null` is allowed. A nested `deletedAt` null would fail, because its path would include the parent keys.
- Arrays are walked as objects, so their keys are index strings such as `0`.
