---
source: tests/integration/persistence/find-by-id-raw.test.ts
source_sha256: 060b1051db82b50becd8f74efd6fec20cef1c78e7e75924d068bae24f2f073b5
context_sha256: 5f9446feb706710f0cac331be2cac5c1276721901b63944e6356be8e291a79cb
generated_at: 2026-12-14T15:46:07.535261+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/persistence/find-by-id-raw.test.ts

## Purpose
Integration test that runs `findByIdRaw` from the persistence repository factory against a real database. The factory's unit test mocks the model, so it can't show what the stored copy actually looks like. This test checks that a snapshot embedded in another document keeps its `_id` and does not pass through the repository's `transform`. It uses a scratch model, which shows the behavior belongs to the factory and not to any one module.

## Key elements
- `Probe` — interface extending mongoose `Document` with a single `name: string` field.
- `probeModel` — throwaway mongoose model `FindByIdRawProbe` built from a schema with only `name`.
- `probes` — repository made with `createRepository<Probe, Wire<Probe>>`. Its `transform` renames `_id` to `renamed`, so any read that applied the transform would lose `_id`. It also configures `searchable` with empty `exact` and a `sortable` entry mapping `name` to `name`.
- Test "returns the stored row with its _id and without the repository transform" — creates a document, calls `findByIdRaw` with the stringified id, and asserts:
  - `_id` equals the stored `_id`.
  - `name` is `'kept'`.
  - there is no `renamed` property.
- Test "answers null for an id nobody stored" — `findByIdRaw` with a fresh `Types.ObjectId()` returns `null`.

## Relationships
- `src/infrastructure/persistence/create-repository.ts` — supplies `createRepository`, the `Wire` type and, through the repository it returns, the `findByIdRaw` method under test.
- `tests/support/setup-test-db.ts` — imported as `@tests/setup-test-db`. `setupTestDb()` is called at module top level to provide the real database the tests run against.

## Notes
- The model is registered globally under the name `FindByIdRawProbe`, so that name must stay unique across the test run.
- `findByIdRaw` is passed a string id, not an `ObjectId`.
