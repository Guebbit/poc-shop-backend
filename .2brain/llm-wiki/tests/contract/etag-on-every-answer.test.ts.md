---
source: tests/contract/etag-on-every-answer.test.ts
source_sha256: fe22802080aadd9c5833083d9cd6d0a6ba7661d0a8f41ec54ba2bda76992427d
context_sha256: f70d73606343cfabb89d7da2f7d4effa4c98553a8b4c42feebd1da7c7e575577
generated_at: 2026-12-19T12:30:18.950115+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/etag-on-every-answer.test.ts

## Purpose
Contract test that proves every shop write which answers a versioned resource (a create, a restore or an action) returns the resource's real `ETag` and a `Content-Location` naming it. This lets the next edit go out without a read. It runs through the real app, and the shared `@tests/contract` `afterEach` also checks each answer against the OpenAPI spec (declared `ETag` must be sent, and undeclared ones must not be). Core-module doors live in a sibling file, `etag-on-every-answer-core.test.ts`.

## Key elements
- `DOORS: Door[]`: seven scenarios, each with a `run()` that sets up data and performs one write, returning `{ answer, resource, bearer, edit }`:
  - `POST /products` (create) and `POST /products/{id}/restore`
  - `POST /orders` (create)
  - `POST /orders/{id}/cancel`, `/restore`, `/override-status` and `/process`
- `DOOR_OPERATIONS`: maps each door name to its OpenAPI `operationId` (e.g. `createProduct`, `cancelOrderById`).
- `NO_DOOR`: tagged writes with no door here. Currently only `checkout`, which points to `src/modules/cart/tests/contract/api.contract.test.ts:725-726`.
- Test groups:
  - **Real tag**: the answer's `Content-Location` must equal the resource. Its `ETag` must be accepted as `If-Match` on a `PATCH` of that resource (expects 200).
  - **Matches a GET**: the answer's `ETag` equals the `ETag` of a GET on `Content-Location` right after (RFC 9110 §8.7).
  - **Spec walk**:
    - Uses `taggedWrites('shop')`.
    - Checks that versioned resources are found (more than 3).
    - Checks that every POST has a door or a `NO_DOOR` entry.
    - Checks that `DOOR_OPERATIONS` and `DOORS` name the same doors.
    - Checks that each write sends `etag`, plus `content-location` unless it is a PATCH.
  - **No resource, no tag**: `POST /products/search` returns neither `ETag` nor `Content-Location`.
  - **Idempotent replay**: a repeated `POST /orders` with the same `Idempotency-Key` returns `Idempotent-Replayed: true` and the same `ETag` and `Content-Location`.

## Relationships
- `tests/support/etag-answers.ts` supplies `EDITS`, `post`, `taggedWrites` and the `Door` type.
- `tests/support/contract.ts` is imported via `@tests/contract` for its spec-checking `afterEach`.
- `tests/support/http.ts` supplies `api` and `authenticateAs`.
- `tests/support/setup-test-db.ts` supplies `setupTestDb`.
- `src/modules/products/tests/factories.ts` supplies `createProduct`.
- `src/modules/orders/tests/factories.ts` supplies `createOrder` and `toOrderItem`.
- `src/modules/tax-rules/tests/factories.ts` supplies `seedStartingRates`, run in `beforeEach`.
- `src/types/index.ts` supplies `OrderStatus`.
- `tests/support/api.ts` is a graph neighbor, but this file does not use it directly in the visible code.

## Notes
- Adding a new tagged POST to the spec fails the "has a door" test until a door is added or the operation is listed in `NO_DOOR`.
- The walk tests include guards (`versioned.size > 3`, non-empty POST list) so they can't pass vacuously.
- PATCH answers are not covered here. `tests/integration/conditional-writes.test.ts` holds them.
- Order restore needs the order to be `canceled` before it is deleted. Override-status and process start from a `paid` order.
