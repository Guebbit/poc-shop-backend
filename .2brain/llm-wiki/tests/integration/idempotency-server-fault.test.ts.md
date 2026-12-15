---
source: tests/integration/idempotency-server-fault.test.ts
source_sha256: 510bf1be8b6abf8d36544d1e260d88d133a32d2b278c65cb48fb08dff374bc39
context_sha256: be47a41aaabdd3ddcdd6f11d78718b0cf8634e98ca0778b54fd8f0f236c2aac2
generated_at: 2026-12-14T15:38:32.904409+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/idempotency-server-fault.test.ts

## Purpose
Integration test that pins what an `Idempotency-Key` does after a handler faults with a 500. It drives `POST /notes`, a route that opts in to idempotency and belongs to the `notes` module, which stays when the shop module is stripped (`// requires-module: notes`). The documented rule is Stripe's v1 behavior: the middleware stores a failed attempt like any other and replays it for the retention window. A retry under the same key therefore gets the stored failure without re-running the handler, and only a new key runs it again. The file's header comment points to `docs/understand/idempotency.md#what-a-failure-stores`.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `PAYLOAD`: a valid note body, `{ title: 'First note', body: 'Hello' }`.
- `beforeEach`: gets a fresh editor bearer token via `authenticateAsRole('editor')`. It creates one account per test because a second account at the same address is refused.
- `send(key)`: posts `PAYLOAD` to `/notes` with the bearer token and the given `Idempotency-Key`.
- `afterEach`: calls `jest.restoreAllMocks()`.
- Test 1, same key: `noteRepository.create` is spied on and rejects once.
  - The first call returns 500.
  - The retry returns 500 with the `idempotent-replayed: true` header.
  - `create` was called only once in total, and `idempotencyRecordModel` holds exactly one record.
- Test 2, new key: after a faulted first call under `fault-key-2`, a call under `fault-key-3` returns 201, and `noteRepository.count({})` is 1.

## Relationships
- `src/infrastructure/http/middlewares/idempotency-model.ts`: supplies `idempotencyRecordModel`, which the test queries with `countDocuments` to check the stored record.
- `src/modules/notes/repository.ts`: supplies `noteRepository`. `create` is spied on to inject the fault and count handler runs, and `count` verifies how many notes were written.
- `tests/support/api.ts` and `tests/support/http.ts`: provide `api()` and `authenticateAsRole`. They are imported through the `@tests/http` alias. Which of the two files defines each helper is not visible here.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, imported via `@tests/setup-test-db`.

## Notes
- The mock uses `mockRejectedValueOnce`, so only the first repository call fails. In the new-key test the second request reaches the real repository and succeeds.
- Replay is detected through the `idempotent-replayed` response header.
- The header comment says the frontend spends a new key on any answer except a lost connection or `409 IDEMPOTENCY_IN_FLIGHT`.
