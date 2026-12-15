---
source: tests/integration/persistence/query-time-limit.test.ts
source_sha256: 7b49f1af115993d2c2745532e7935aea5cbbcca6ce85c36f60c18602dc58c54a
context_sha256: f66e489dcaf4a7dc1c347835ebb4ade2760086fb3e4c9f691495a2e4928d4428
generated_at: 2026-12-14T15:46:31.742022+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/persistence/query-time-limit.test.ts

## Purpose
Integration test that checks the per-query time limit (`configureMongoose`'s `maxTimeMS`) against a real MongoDB. A mock cannot show that mongod itself kills a query that runs past the limit (error 50, `MaxTimeMSExpired`), so these cases run a server-side `sleep` to simulate a query that scans too much. They cover `find` and `aggregate`, and they cover queries that name their own limit.

## Key elements
- `probeModel`: a throwaway Mongoose model (`TimeLimitProbe`, one `name` field). A single row is enough because `$where` runs once per row.
- `MAX_TIME_MS_EXPIRED` (`50`): the server error code expected on a kill.
- `slowFilter(ms)`: a `$where` filter that sleeps server-side for `ms`.
- `slowAggregateStage(ms)`: a `$match`/`$expr`/`$function` stage that sleeps. It uses `$function` because `$where` is refused inside `$match`.
- `beforeEach`: inserts one `{ name: 'a' }` document.
- `afterAll`: calls `configureMongoose()` with no argument to restore the suite's default ceiling for later files in the same worker.
- `describe('maxTimeMS')` cases:
  - A `find` past the limit rejects with code 50.
  - An `aggregate` past the limit rejects with code 50.
  - A killed query passed through `databaseErrorInterpreter` yields `[503, 'Query timed out']`.
  - A query inside the limit is left alone.
  - A query that names its own `.maxTimeMS()` keeps it, including `0` (no limit).
  - `configureMongoose(0)` lifts the limit.
- `describe('a multi-document write')`: an `updateMany` with a slow `$where` completes under the global limit and reports `modifiedCount` 6. The global limit never reaches multi-document writes, so a kill cannot leave one half-applied.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` is called at module level to provide the real database.
- `@infrastructure/runtime/database`: supplies `configureMongoose(ms)`, the function under test. It sets the global `maxTimeMS`.
- `@infrastructure/http/errors`: supplies `databaseErrorInterpreter`. The test feeds it the real driver error to confirm the 503 mapping.

## Notes
- Tests use short limits (150 ms) against longer sleeps (400–1500 ms), so they depend on real timing.
- Per the file comments, Mongoose applies the global limit to find, count, distinct, aggregate and `findOneAndUpdate`, but not to `updateOne`, `updateMany` or `deleteMany`.
- A limit set directly on a multi-document write would reach it and could leave the rows already visited modified. For that reason the code sets no such limit.
- Scheduled jobs and the export opt into longer limits by naming their own limit on the query.
