---
source: tests/integration/persistence/conditional-status.test.ts
source_sha256: 70cf9372a4f86033cf3327f2d52633dac1d37bda8e4e3aa1aa19c08df9460638
context_sha256: 76d9bb92f3a5b951da9137f80215c8d6c6e098591d8613ee4dc26e786392678d
generated_at: 2026-12-14T15:45:56.647592+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/persistence/conditional-status.test.ts

## Purpose
Integration test for `updateStatusIfIn`, run against a real MongoDB instance. It checks what the database does with two racing filtered writes, which a mock cannot show.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `ProbeDocument`: a minimal interface with `status`, `scope`, and an optional `stampedAt` date.
- `probeModel`: a throwaway Mongoose model (`ConditionalStatusProbe`) built from `ProbeDocument`. It lets the helper be tested without a domain module.
- `describe('updateStatusIfIn')` with three cases:
  - **Race:** two concurrent calls move a `pending` document to `paid`. Exactly one returns a truthy result, and the stored status is `paid`.
  - **Stamps:** with allowed statuses `['pending', 'held']` and `set: { stampedAt }`, the returned document has status `paid` and the given `stampedAt`. The test name says the stamps are written in the same statement and that the row is returned as it now stands.
  - **No match:** a document with a different status (`shipped` when `['pending']` is allowed) resolves to a null result. A filter with the wrong `scope` (`b` instead of `a`) also resolves to a null result, even though the status matches.

## Relationships
- Imports `updateStatusIfIn` from `src/infrastructure/persistence/conditional-status.ts` (via the `@infrastructure/persistence/conditional-status` alias). This is the unit under test.
- Imports `setupTestDb` from `tests/support/setup-test-db.ts` (via the `@tests/setup-test-db` alias) to provide the database connection and lifecycle.

## Notes
- The call shape is `updateStatusIfIn(model, filter, fromStatuses, toStatus, { set }?)`. The tests show it returning the updated document on a match and a null result when nothing matched.
- The race test asserts only that exactly one result is truthy, not which caller wins.
