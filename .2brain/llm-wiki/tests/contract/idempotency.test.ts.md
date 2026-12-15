---
source: tests/contract/idempotency.test.ts
source_sha256: fbb41907aebe1c63fee813c67ecbdc3ccb2733705c32ca85c0976cf7bcf84e79
context_sha256: 968122a7f7011082e9d1970295f4802c3a6ff655d297292f8cf3472b0763f5cf
generated_at: 2026-12-14T15:18:07.959376+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/idempotency.test.ts

## Purpose
Contract test for the `Idempotency-Key` middleware's behaviour against a real database, driven through `POST /notes` (an opted-in route of the `notes` module, which remains when the shop is stripped). It covers the three-way branch on a key collision: replay, mismatch, and in-flight. The pure fingerprinting logic is covered separately by `tests/unit/infrastructure/http/middlewares/idempotency.test.ts`.

## Key elements
- `PAYLOAD`: a valid note body (`{ title: 'First note', body: 'Hello' }`) reused by the replay cases.
- `bearer` / `beforeEach`: authenticates as the `editor` role before each test and stores the bearer token.
- `create(body, key?)`: helper that POSTs `/notes` as the editor and sets the `Idempotency-Key` header only when a key is passed.
- Test cases in `describe('Idempotency-Key — POST /notes')`:
  - Same key and same body: replays the first 201 response with `idempotent-replayed: true`, leaving one ledger row and one note.
  - Replayed refusal: a repeated 422 keeps its status, `application/problem+json` type and body, and is marked replayed.
  - Same key with a different body: 422 with error code `IDEMPOTENCY_KEY_MISMATCH`.
  - In-flight: the record is forced back to `state: 'in_flight'`, and a repeat request gets 409 with `IDEMPOTENCY_IN_FLIGHT`.
  - Malformed key (`'has a space'`): 422, and no ledger row is written.
  - No key: the request runs normally (201) with no ledger row.

## Relationships
- `src/infrastructure/http/middlewares/idempotency-model.ts`: provides `idempotencyRecordModel`, which the tests use to count ledger rows (`countDocuments`) and to force a record's `state` with `updateOne`.
- `tests/support/api.ts` / `tests/support/http.ts`: the test imports `api` and `authenticateAsRole` from `@tests/http`, which are used to issue requests and obtain the editor bearer.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at the top level to provide the real database.
- `tests/support/contract.ts`: imported for side effects via `@tests/contract`.

## Notes
- The first line, `// requires-module: notes`, marks the test as dependent on the `notes` module.
- The in-flight case is simulated by editing the stored record rather than sending concurrent requests, since the end-to-end HTTP test cannot otherwise reach that branch without two real concurrent sockets.
- A fresh account is created in each test because a second account at the same address is refused.
