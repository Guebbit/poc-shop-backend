---
source: src/modules/users/tests/integration/repository.test.ts
source_sha256: 09315b2f8b8c1d921bc0f147a130c0ab63ee173e449de59a78745b9f17552b2c
context_sha256: af8f647db465ad24b8454a4eab0b6808cb282ad45b8b0c42a79cb0baa57eb7fc
generated_at: 2026-12-14T14:45:51.207056+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/repository.test.ts

## Purpose
Integration tests for `userRepository`, run against the in-memory Mongo database that `setupTestDb()` wires up. They cover the generic CRUD surface that comes from the repository factory, plus the token-facing methods this module adds on top of it (image writeback and MFA attempt reservation).

## Key elements
- `setupTestDb()` is called at the top level to provision and reset the test database.
- `liveAndDeleted()` is a helper that seeds one live user (`live@example.com`) and one soft-deleted user (`gone@example.com`).
- `lockMinutes(id)` is a helper that reads the stored `mfaLockedUntil` and returns the remaining lock time in minutes.
- `describe` blocks for the following repository methods:
  - `create`: returns a Mongoose document, and the password is hashed by the pre-save hook rather than stored as plain text.
  - `findById` and `findOne`: return a document on a match and `null` otherwise.
  - `findAll`: covers no filter, `limit`, `skip`, query filtering, and lean (plain object) results with no `save()`.
  - `search`: a table-driven test of the `deleted` option (`only`, `exclude`, `include`, and undefined), always called with `UNSCOPED`.
  - `count`: covers no filter, a filter, and an empty collection.
  - `save`: persists in-memory mutations.
  - `deleteOne`: hard-deletes the document.
  - `updateMany`: updates only the documents that match the filter.
  - `writebackImage`: returns `true` and writes the digested URLs when the document's `pendingImageKey` matches, returns `true` again for a duplicate run, and returns `false` for a stale job whose key no longer matches.
  - `reserveMfaAttempt`: a table-driven test of lock duration against the running failure total (15, 30, 60, then a 120-minute cap), using the policy `{ maxFailures: 10, lockMs: 15 min, lockMaxMs: 120 min }`. It expects `{ reserved: true, lockedNow: true }`. The file continues past this point with a test about parallel reservations at the edge.

## Relationships
- Under test: `src/modules/users/repository.ts`, imported as `userRepository` via a relative path.
- `src/modules/users/model.ts`: imports `userModel` directly (aliased `Users`) to seed or inspect state that the repository does not expose, such as `pendingImageKey` and the MFA failure counters. This reaches into the module's own internals, which the boundary lint rules allow.
- `src/modules/users/tests/factories.ts`: supplies `makeUser`, `createUser` and `PLAIN_PASSWORD`.
- `src/infrastructure/persistence/create-repository.ts`: supplies the `UNSCOPED` constant passed to `search`. This is also where the generic CRUD methods under test come from.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, the in-memory Mongo lifecycle.
- `tests/support/stub.ts`: provides `asStub`, used to read the `save` property on a lean result.

## Notes
- The test imports the model directly, not through the module barrel, because no sibling module needs it exported there.
- `toSorted()` is used in the `search` tests to compare emails regardless of order.
- The `writebackImage` duplicate-run case expects `true` so that a twin job's files are not deleted. A stale job gets `false`.
