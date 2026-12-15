---
source: src/modules/tasks/tests/integration/model.test.ts
source_sha256: e9dbbddae1bad82c0b4c516a3f9f675c81f6e9f0fbe552f8a16cb5085ac7f6c4
context_sha256: 8274306129420cf1cd1a048e8a466260e356dba3a82da1c8acddb93d1318fcfe
generated_at: 2026-12-14T14:28:48.948033+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/model.test.ts

## Purpose
Integration tests for the tasks Mongoose model. They check that the model creates the expected TTL (retention) indexes. They also check that task responses never leak `_id`/`__v`. This holds on both response paths: a hydrated document (`toJSON`) and a `.lean()` list result (mapped manually via `applyTaskTransform`).

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `createTask()`: helper that creates a task through `taskRepository.create` with valid required fields (`email`, `subject`, `message`).
- `describe('retention clocks')`:
  - Reads `taskModel.collection.indexes()` and filters to indexes with `expireAfterSeconds`. It expects a TTL index on `createdAt` with partial filter `{ source: 'visitor' }`, and a TTL index on `closedAt`.
  - Expects an index named `tasks_spam_ttl` on `closedAt`. It has `expireAfterSeconds` of 30 days (`30 * 86_400`) and partial filter `{ resolution: 'spam' }`.
- `describe('task serialization')`:
  - `toJSON()` output has `id` equal to `_id.toString()`, and the serialized JSON contains neither `_id` nor `__v`.
  - `taskService.search({}, callerContextAs('admin'))` returns one item. Its `id` is a 24-character hex string, and `_id` and `__v` are undefined.

## Relationships
- `src/modules/tasks/model.ts`: provides `taskModel`, whose collection indexes and `toJSON` are tested.
- `src/modules/tasks/repository.ts`: provides `taskRepository`, used by `createTask()` to seed test data.
- `src/modules/tasks/services/index.ts`: provides `taskService`, whose `search` is the lean-list path under test.
- `tests/support/setup-test-db.ts`: `setupTestDb` (imported via `@tests/setup-test-db`).
- `tests/support/callers.ts`: `callerContextAs('admin')` builds the caller context for the service call.
- `tests/support/stub.ts`: `asStub` casts the result item to a `Record<string, unknown>` for property checks.

## Notes
- The index assertions use `arrayContaining`, so other indexes may exist alongside the ones checked.
- The spam TTL index shares the `closedAt` key with the closed-task TTL index. It is a separate index named `tasks_spam_ttl`, with a partial filter on `resolution: 'spam'`.
