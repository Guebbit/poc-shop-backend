---
source: src/modules/tasks/tests/integration/accepted-response.test.ts
source_sha256: aae4898a31b477bb376beb7941b29089ba86c67967c22a415cfc79c1abd2929b
context_sha256: 46379939391c445599bcffd4013ac22bde7f6357a6086340c410fde855cb7a81
generated_at: 2026-12-14T14:27:40.956602+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/accepted-response.test.ts

## Purpose
Integration test that checks `POST /tasks` returns a bare 202 response: no `Content-Type` header and an empty body. It runs through the real route, so the idempotency ledger's capture and replay behavior is covered by the assertions too.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `CONTACT_PAYLOAD`: a valid contact message (`name`, `email`, `subject`, `message`) used as the request body.
- `send()`: posts `CONTACT_PAYLOAD` to `/tasks` with the fixed header `Idempotency-Key: contact-key-1`.
- Test 1: an un-keyed POST returns status 202, has no `content-type` header, and `response.text` is `''`.
- Test 2: sends the same keyed request twice. The replay must return 202 with `idempotent-replayed: true`, no `content-type`, an empty body, and exactly one task stored (checked with `findAllTasks()`).

## Relationships
- `tests/support/http.ts` (imported as `@tests/http`): provides `api()`, the HTTP client used to issue requests.
- `tests/support/setup-test-db.ts` (imported as `@tests/setup-test-db`): provides `setupTestDb`.
- `src/modules/tasks/tests/factories.ts`: provides `findAllTasks`, used to count persisted tasks.
- `tests/support/api.ts`: a graph neighbor, but this file does not import it directly.

## Notes
- The ledger write is fire-and-forget. The replay test therefore retries `send()` up to 20 times, 50 ms apart, for as long as the response is 409. It then asserts on the first non-409 response.
- Because of that polling, a replay that never leaves 409 fails the status assertion instead of hanging.
