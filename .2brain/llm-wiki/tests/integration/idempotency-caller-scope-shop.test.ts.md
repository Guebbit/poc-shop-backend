---
source: tests/integration/idempotency-caller-scope-shop.test.ts
source_sha256: be01cb777425e6d78f7bfb4e1699f8730c7386c6c4603a562c345769a3108222
context_sha256: e714a52c61971cb57d66cc6886bbc60b7ed4857431ce2194c8f57d58149b3529
generated_at: 2026-12-14T15:38:20.529264+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/idempotency-caller-scope-shop.test.ts

## Purpose
Integration test verifying that an `Idempotency-Key` is scoped per caller for anonymous callers: an anonymous request reusing a key first used by a signed-in user is executed fresh rather than replayed. It is the anonymous half of the caller-scope rule; the signed-in half lives in `idempotency-caller-scope.test.ts`. It lives in its own file because it needs a route accepting anonymous callers (`POST /tasks`), so it is tagged `// requires-module: tasks` and tiers without the tasks module omit it.

## Key elements
- `setupTestDb()` — called at module level to set up the test database.
- `PAYLOAD` — identical request body (name, email, subject, message) sent by both callers, so only the caller differs.
- `KEY` — the shared `Idempotency-Key` value (`shared-key-1`).
- The single test: authenticates as `user` via `authenticateAs`, posts to `/tasks` with the bearer token and key, then posts again anonymously with the same key and payload. It asserts:
  - the anonymous response is `202`;
  - no `idempotent-replayed` header is present;
  - `idempotencyRecordModel.countDocuments({ key: KEY })` equals `2`, meaning one record per caller.

## Relationships
- `src/infrastructure/http/middlewares/idempotency-model.ts` — supplies `idempotencyRecordModel`, queried directly to count stored records for the key.
- `tests/support/setup-test-db.ts` — provides `setupTestDb` (imported via the `@tests/setup-test-db` alias).
- `tests/support/http.ts` — provides `api` and `authenticateAs` (imported via the `@tests/http` alias).
- `tests/support/api.ts` — listed as a graph neighbor, but not imported directly in this file.

## Notes
- The docs reference is `docs/understand/idempotency.md#how-it-works`.
- The first request's response is not asserted; it only seeds the record for the signed-in caller.
