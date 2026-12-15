---
source: tests/integration/persistence/strict-query.test.ts
source_sha256: 63c2280d7b8c28d4913c9a6ca891c18a1c6b05268c429a18f403dba98714ad81
context_sha256: b65b735957b2370ba6c14dcb490d42370af4f90beb30ffa9f992b901afc45003
generated_at: 2026-12-14T15:46:51.961932+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/persistence/strict-query.test.ts

## Purpose
Integration test that verifies Mongoose's `strictQuery: 'throw'` setting (applied by `applyMongooseDefaults`) against a real test database. With it, a filter on a path the schema doesn't declare is rejected rather than silently dropped, so a typo like `find({ emial })` can't degrade into "match everything". Operators on declared paths are not affected.

## Key elements
- `setupTestDb()` — called at module level to provision the test database for the suite.
- `probeModel` — a throwaway `StrictQueryProbe` model with a single declared path, `name`, so `nope` serves as the undeclared path.
- Test: `mongoose.get('strictQuery')` is `'throw'` as set by the suite bootstrap.
- Test: calling `applyMongooseDefaults()` again is idempotent; the setting stays `'throw'`.
- Test: `probeModel.find({ nope: 'a' })` rejects with `StrictModeError`.
- Test: `probeModel.find({ name: 'a' })` still resolves and returns one document.
- Test: `noteModel.bulkWrite` with an `updateOne` upsert whose filter includes an undeclared path (`nope`) rejects with `StrictModeError`.

## Relationships
- `src/infrastructure/runtime/mongoose-defaults.ts` — provides `applyMongooseDefaults`, the code under test. The test calls it directly for the idempotency check and relies on the suite bootstrap having already applied it.
- `src/modules/notes/model.ts` — provides `noteModel`, used to check that the strict behavior also covers real-module `bulkWrite` filters.
- `tests/support/setup-test-db.ts` — provides `setupTestDb`, imported via the `@tests/setup-test-db` alias, to set up the real database.

## Notes
- The first test depends on the global test bootstrap having already applied the defaults. The file itself only re-applies them in the idempotency test.
- Path aliases (`@tests`, `@infrastructure`, `@modules`) are used for imports.
