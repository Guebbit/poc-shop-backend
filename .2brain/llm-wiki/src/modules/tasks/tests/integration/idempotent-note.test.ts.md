---
source: src/modules/tasks/tests/integration/idempotent-note.test.ts
source_sha256: 7e141cf0207034dece5820327d3027da6da44de9af2570ef980fc74974483d42
context_sha256: 30395c8d7dac1347c882971dc3f9948598a5e10754ca3f0fe8b4c5a4ae6497a2
generated_at: 2026-12-14T14:28:38.076092+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/idempotent-note.test.ts

## Purpose
Integration test for `POST /tasks/{id}/notes` when sent with an `Idempotency-Key` header. A task note has no delete endpoint, so a retry after a lost response must replay the original answer and not append the note a second time.

## Key elements
- `note(taskId, bearer, key, body)`: helper that posts `{ body }` to `/tasks/{id}/notes` with the `Authorization` and `Idempotency-Key` headers set.
- `threadOf(taskId)`: reads the task straight from `taskModel` (`findById().lean()`) and returns the ordered list of note bodies. It returns an empty list if the task or its notes are missing.
- Test "appends one note and replays its answer to a retry":
  - Sends the same request twice through `sendTwice` with the same key.
  - Expects both responses to have status 200.
  - Expects the retry to carry `idempotent-replayed: true` and a body equal to the first response's body.
  - Expects the thread to contain exactly one note.
- Test "appends another note for a new key": sends a note twice under `task-note-1`, then a third note under `task-note-2` with the same body. Expects the thread to contain two notes, so a new key is a new note.

## Relationships
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to set up the test database.
- `tests/support/http.ts`: provides `api()` for requests and `authenticateAsRole('admin')`, which returns the bearer token.
- `tests/support/replay.ts`: `sendTwice` issues the request twice and returns `{ first, retry }`.
- `src/modules/tasks/model.ts`: `taskModel` is used to check the persisted notes directly.
- `src/modules/tasks/tests/factories.ts`: `createSystemTask` creates the task under test.

The invoicing, notes and orders services listed as graph neighbors are not used directly in this file.

## Notes
- Both tests authenticate as `admin`.
- The tests assert on the database state (`threadOf`), not only on the HTTP responses. This is what shows that the replay did not append a duplicate.
