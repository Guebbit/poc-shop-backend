---
source: tests/contract/soft-delete-restore.test.ts
generated_at: 2026-12-19T12:31:40.468670+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/soft-delete-restore.test.ts

## Purpose
A spec-driven contract test that checks every soft-deletable record follows the same lifecycle: delete, hidden from lists, repeatable delete, restore, and hard delete. No module is listed by hand. Each `POST …/{id}/restore` operation in the API spec identifies one record. Its DELETE, `/hard` and list operations are derived by trimming that path. A module that adds a restore later is covered on its first run. The world is seeded as a plain customer, and an admin does the deleting and restoring.

## Key elements
- `RESTORES`: every `post` operation whose path matches `/<prefix>/{id}/restore`. The regex rejects `/account/restore`, which is the owner's own restore and not a record's.
- `operationOn(method, path)`: finds the spec operation for a verb and path. It throws if the spec has none.
- `notDeletedCode(operation)`: returns the single `*_NOT_DELETED` code listed under the operation's 409 response in `errorCodeIndex()`. It throws unless exactly one is listed.
- The `describe` block has a sanity test that `RESTORES` is non-empty, plus an `it.each` over `RESTORES` (one case per restore path). Each case runs these steps:
  1. A plain user reads the live record. The status must be 200, or 200/403 when the read requires auth. A 403 marks the record as not readable by the plain user.
  2. An admin soft-deletes the record and gets 204. The default list omits the id. `?deleted=include` and `?deleted=only` both contain it. A readable plain user then gets 404.
  3. A repeat DELETE returns 204 and the row stays hidden.
  4. Restore returns 200 with the record's `id`, and the default list contains it again.
  5. A second restore returns 409 with the `*_NOT_DELETED` code.
  6. A hard delete (`…/hard`) returns 204, and a following restore returns 404.

## Relationships
- `@tests/contract` is imported for its side effects only.
- `tests/support/http.ts` supplies `api()` (the request builder) and `authenticateAs('user' | 'admin')`, which returns a bearer token (and the user, for the plain role).
- `tests/support/setup-test-db.ts` supplies `setupTestDb()`, which is called at module load.
- `tests/support/spec-walk.ts` supplies `listOperations`, `errorCodeIndex` and the `Operation` type, which are used to discover operations and error codes from the spec.
- `tests/support/spec-world.ts` supplies `seedWorld`, `buildUrl`, `prepareForDelete` and `requiredHeadersOf`. They seed the records, build concrete URLs, make a record deletable, and set the headers an operation requires.
- `tests/support/api.ts` is listed as a neighbor, but this file does not import it directly.

## Notes
- Each record's `{id}` is taken from the last segment of the URL that `buildUrl` builds from the seeded world.
- The test requires each restorable record to have matching spec operations for `GET` on the record, `GET` on the collection, `DELETE` on the record, and `DELETE …/hard`. If one is missing, `operationOn` throws.
- The header comment points to `docs/build/contract-testing.md#file-map` for further documentation.
