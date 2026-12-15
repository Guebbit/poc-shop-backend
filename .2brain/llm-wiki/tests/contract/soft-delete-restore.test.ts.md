---
source: tests/contract/soft-delete-restore.test.ts
source_sha256: e4be807f8e6168dc8fe8be56b62b93eb8a4bdc1a6ba70a37c4938901640b7fd2
context_sha256: a341f34b00b90c96f64ce267637e7203b097ae66f1db19c8f52df49af712f7ee
generated_at: 2026-12-14T15:20:06.945467+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/soft-delete-restore.test.ts

## Purpose
A spec-driven contract test that holds every soft-deletable record to the same lifecycle: soft delete, hidden from the default list, repeatable delete, restore, and hard delete. No modules are listed by hand. Records are discovered from the OpenAPI spec through each `POST …/{id}/restore` operation, so a newly added restore is tested on its first run.

## Key elements
- `RESTORES`: all spec operations that are `post` and match `/^\/[^{}]+\/\{id\}\/restore$/`. This excludes `/account/restore`, which is the owner's own endpoint rather than a record's.
- `operationOn(method, path)`: looks up the spec operation for a verb and path. It throws if the spec has none.
- `notDeletedCode(operation)`: returns the single `*_NOT_DELETED` error code listed under the restore's `409` response. It throws unless exactly one is listed.
- A sanity test that `RESTORES` is non-empty.
- `it.each(RESTORES)`: one test per restore path. It derives the record path, the collection path, and the matching `DELETE`, `DELETE …/hard`, record read (`get`) and list (`get`) operations. It then seeds a world as a plain `user` and acts as `admin` through local helpers (`asAdmin`, `idsListed`, `adminStatus`, `plainReadStatus`, `restoreIt`).

Per-record sequence:
1. A plain caller reads the live row. The status must be 200, or 200/403 when the read requires auth. A 403 means the record is staff-only and the later plain-read check is skipped.
2. After `prepareForDelete`, an admin DELETE returns 204. The record is absent from the default list and present under `?deleted=include` and `?deleted=only`. A plain read then returns 404.
3. A repeat DELETE returns 204 and the record stays hidden.
4. Restore returns 200 with the record's `id`, and the record is back in the list.
5. A second restore returns 409 with the `*_NOT_DELETED` code.
6. After a hard delete (204), restore returns 404.

## Relationships
All imports use aliases (`@tests/…`) that resolve to the support modules below.
- `tests/support/contract.ts`: imported for side effects (`import '@tests/contract'`) only. This file does not use any of its exports.
- `tests/support/http.ts`: provides `api()` and `authenticateAs('user' | 'admin')`, returning bearer tokens and the user.
- `tests/support/setup-test-db.ts`: `setupTestDb()` prepares the test database.
- `tests/support/spec-walk.ts`: provides `listOperations`, `errorCodeIndex` and the `Operation` type, which are used to read the spec.
- `tests/support/spec-world.ts`: provides `seedWorld`, `buildUrl`, `prepareForDelete` and `requiredHeadersOf`, which seed the data and build URLs and headers for each record.
- `tests/support/api.ts`: listed as a graph neighbor but not imported directly by this file.

## Notes
- The world is seeded as a plain customer, so the record belongs to that customer. Deleting and restoring are done by an admin.
- The test throws if the spec lacks the `DELETE`, `/hard`, `GET` or list operation for a restorable record, so a new restore needs all four in the spec.
- The steps within one record's test run in order and share state, so the order matters.
