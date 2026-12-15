---
source: src/modules/addresses/tests/integration/idempotent-create.test.ts
source_sha256: 233cc101121f45f915e1cccb2e9be5b0d11e99089d057e351b01757990cc01f9
context_sha256: e15e3aec56ae5a63d0a76fc8e1a32e2777f5ac0e41fbeae2d3a255f63d72f82c
generated_at: 2026-12-14T12:04:40.162277+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/tests/integration/idempotent-create.test.ts

## Purpose
Integration test for `POST /account/addresses` when called with an `Idempotency-Key` header. It checks that a retry with the same key replays the first response and doesn't write a duplicate. A duplicate would use up a slot of the address cap. It also checks that a new key still creates a new entry.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `add(bearer, key)`: helper that POSTs the `HOME` fixture to `/account/addresses` with the given `Authorization` and `Idempotency-Key` headers.
- `addressesOf(userId)`: helper that returns the stored addresses by calling `addressService.list(userId)` and unwrapping `.addresses`.
- Test "writes one entry and replays its answer to a retry":
  - Sends the same request twice with `sendTwice`.
  - Expects `201` on both responses.
  - Expects the retry to carry the header `idempotent-replayed: true`.
  - Expects the retry body to equal the first body.
  - Expects exactly one stored address.
- Test "writes another entry for a new key: two clicks make two":
  - Sends once with `address-key-1` (via `sendTwice`), then once with `address-key-2`.
  - Expects `201` for the second request.
  - Expects two stored addresses.

## Relationships
- `src/modules/addresses/service.ts`: this file imports `addressService` and calls its `list` method to read back the persisted state, so the assertions check the stored data and not only the HTTP response.
- `src/modules/addresses/tests/integration/fixtures.ts`: provides the `HOME` payload used as the request body.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.
- `tests/support/http.ts`: provides `api()` (the request builder) and `authenticateAs('user')`, which returns `{ user, bearer }`.
- `tests/support/replay.ts`: provides `sendTwice`, which returns `{ first, retry }`.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- Each test authenticates a fresh user, so the stored-entry counts are per user.
- The idempotency behavior itself (key storage and replay) isn't implemented here. The tests only check it through the HTTP surface and the service's `list`.
