---
source: tests/integration/persistence/command-metrics.test.ts
source_sha256: f607714b6d0c946fcbfad836744ca92f426a34039676ee51f228801102097121
context_sha256: 7056be381c2b4fd82ff56942c5612f6537286ebb199cb6ba100ff3f6a5ae33c8
generated_at: 2026-12-14T15:45:47.631617+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/persistence/command-metrics.test.ts

## Purpose
Integration test that checks the database command histogram (`databaseOperationDuration`) against a real driver and test database. It verifies that the metric captures calls made directly on a Mongoose model, bypassing any repository, under that call's own collection name. It also verifies that a failed command is labelled differently from a successful one.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database for the suite.
- `observations(labels)`: helper that reads `databaseOperationDuration.get()` and returns the `db_client_operation_duration_seconds_count` value for the sample matching the given `collection`, `operation` and `outcome` labels. It returns `0` if no sample matches.
- Test `observes a direct Model.updateOne under its own collection`: runs `leaseModel.updateOne(...)` and expects the count for `{collection: leaseModel.collection.name, operation: 'update', outcome: 'success'}` to rise by exactly 1.
- Test `records a rejected command with outcome error`: runs `leaseModel.collection.aggregate([{ $noSuchStage: {} }]).toArray()`, expects it to reject, and expects the count for `{operation: 'aggregate', outcome: 'error'}` to rise by exactly 1.

## Relationships
- `src/infrastructure/persistence/command-metrics.ts`: provides `databaseOperationDuration`, the histogram under test.
- `src/infrastructure/persistence/lease.ts`: provides `leaseModel`. The tests use it as an arbitrary real model and take the collection name for the metric labels from it.
- `tests/support/setup-test-db.ts`: provides `setupTestDb` (imported as `@tests/setup-test-db`), which sets up the database the commands run against.

## Notes
- Each test reads the count before and after the action and asserts a delta of +1. It never asserts an absolute value, so earlier observations do not affect the result.
- The error test uses an unknown pipeline stage on purpose. In the test's own comment, the server replies `ok:0`, which the driver reports as a failed command. A duplicate-key insert would not work, because that returns `ok:1` with a write error inside.
- The failure case goes through `collection.aggregate` rather than a Model method, so it also exercises the raw driver collection.
