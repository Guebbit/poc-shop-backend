---
source: src/modules/tasks/tests/integration/schema-contract.test.ts
source_sha256: d51c026d686eed8a77a00721be7779f7220aedecd2156df51e635bded2246fac
context_sha256: 4908f6b189dcee88ec86c92362650026f7865c06aab3d3dd3a8daa6e3e03d8f0
generated_at: 2026-12-14T14:29:32.480348+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/schema-contract.test.ts

## Purpose
Integration test for the tasks Mongoose schema's own declared behaviour (defaults, `required` fields, `select: false` on credentials, per the module docblock). It runs against a real Mongo instance rather than a mock, because these are Mongoose behaviours and a mocked model would only assert the mock's idea of them. The only test currently in the file covers JSON serialisation.

## Key elements
- `setupTestDb()` — called at module scope to set up the test database for the suite.
- `describe('task schema')` — the test suite.
  - `payload` — shared fixture with `email`, `routeSet` (`'TaskDisplay'`), `subject` and `message`.
  - Test `serialises to id, never _id or __v` — creates a task via `taskRepository.create(payload)`, calls `toJSON()`, and asserts that `id` equals `String(task._id)` and that neither `_id` nor `__v` appears in the output.

## Relationships
- `src/modules/tasks/repository.ts` — provides `taskRepository`, whose `create` is used to persist the task under test.
- `tests/support/setup-test-db.ts` — provides `setupTestDb` (imported via the `@tests/setup-test-db` alias), which prepares the real Mongo test database.

## Notes
- The docblock says the file covers defaults, `required` fields and `select: false` on credentials, but only the `toJSON` serialisation test is present.
- It goes through the repository rather than the model directly, so the repository's `create` is part of what is exercised.
- Path aliases `@tests/*` and `@modules/*` are used for imports.
