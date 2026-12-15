---
source: tests/integration/idempotency-caller-scope.test.ts
source_sha256: 754e7ade41777977a520a907afdc25561d3523c47f6c4445a7bc52c4bf500496
context_sha256: be47a41aaabdd3ddcdd6f11d78718b0cf8634e98ca0778b54fd8f0f236c2aac2
generated_at: 2026-12-14T15:38:26.057906+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/idempotency-caller-scope.test.ts

## Purpose
Integration test verifying that an `Idempotency-Key` is scoped per caller: the same key and body sent by a different signed-in user is executed fresh, not replayed from the first caller's stored response. It is driven through `POST /notes` and requires the `notes` module (`// requires-module: notes`). The anonymous-caller counterpart lives in `tests/integration/idempotency-caller-scope-shop.test.ts`, because Supertest sends every request from one IP and so can't distinguish anonymous callers. An account id can.

## Key elements
- `setupTestDb()` — called at module level to prepare the test database.
- `PAYLOAD` — identical body (`{ title: 'First note', body: 'Hello' }`) used by every caller so only the caller differs.
- `KEY` — the shared `Idempotency-Key` value (`'shared-key-1'`).
- Single test, "runs a second signed-in caller fresh…":
  - Authenticates two users with different roles (`editor` as alice, `manager` as bob) via `authenticateAsRole`.
  - Each posts the same payload with the same key to `/notes`.
  - Asserts both get `201`, the second has no `idempotent-replayed` header, `noteRepository.count({})` is `2`, and `idempotencyRecordModel.countDocuments({ key: KEY })` is `2`.

## Relationships
- `src/infrastructure/http/middlewares/idempotency-model.ts` — supplies `idempotencyRecordModel`, queried directly to confirm that one stored record exists per caller for the same key.
- `src/modules/notes/repository.ts` — supplies `noteRepository`, used to confirm that two notes were actually created (no replay).
- `tests/support/api.ts` / `tests/support/http.ts` — provide `api()` (the request client) and `authenticateAsRole()` (returns a `bearer` Authorization value). The file imports them through the `@tests/http` alias.
- `tests/support/setup-test-db.ts` — provides `setupTestDb()`, imported through the `@tests/setup-test-db` alias.

## Notes
- Documented in `docs/understand/idempotency.md#how-it-works`.
- The absence of the `idempotent-replayed` response header is the signal that the request was not treated as a replay.
