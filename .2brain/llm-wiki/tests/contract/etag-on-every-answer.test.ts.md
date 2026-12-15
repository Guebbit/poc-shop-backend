---
source: tests/contract/etag-on-every-answer.test.ts
source_sha256: b62052b67a44091dc58a69a7743871d4f3616da813826704a2ec87bcde6218fc
context_sha256: 6b08c106ff2d3bf61735b7974f9fb9e787a21e0c188d7900cdd7147448311fc5
generated_at: 2026-12-14T15:18:01.420304+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/etag-on-every-answer.test.ts

## Purpose
Contract test suite proving that shop-module writes which answer a resource (creates, restores, actions) return the resource's real `ETag` plus a `Content-Location`, so the next edit needs no read (RFC 9110 §8.8.3, §15.3.2, §6.4.2). It also checks that writes answering no resource carry no tag, and that idempotent replays keep both headers. The core-module equivalents live in `tests/contract/etag-on-every-answer-core.test.ts`.

## Key elements
- `DOORS`: a list of `Door` entries, each with a `name` and a `run()` that performs one write and returns `{ answer, resource, bearer, edit }`. Covered doors:
  - `POST /products`
  - `POST /products/{id}/restore`
  - `POST /orders`
  - `POST /orders/{id}/cancel`
  - `POST /orders/{id}/restore`
  - `POST /orders/{id}/override-status`
  - `POST /orders/{id}/process`
- `DOOR_OPERATIONS`: maps each door name to its OpenAPI `operationId`. A test checks that its keys match the `DOORS` names exactly.
- `NO_DOOR`: maps tagged writes that have no door here (currently `checkout`) to the place that proves their `ETag` and `Content-Location`.
- Door tests (`it.each(DOORS)`):
  - The answer status is below 300, and `Content-Location` equals the resource. The answer's `ETag` is then accepted as `If-Match` on a `PATCH` of that resource, which returns 200 (Express's byte-hash tag would get a 412).
  - The answer's `ETag` equals the `ETag` of a `GET` on the resource right after (RFC 9110 §8.7).
- Contract-walk describe block:
  - Uses `taggedWrites('shop')` to get `versioned` and `writes`.
  - Asserts that versioned resources exist, and that every POST write has a door or a `NO_DOOR` entry.
  - For each write, asserts the headers actually sent include `etag`. Non-PATCH writes must also include `content-location`.
- Search test: `POST /products/search` answers 200 with neither `ETag` nor `Content-Location`.
- Replay test: two `POST /orders` calls with the same `Idempotency-Key` return the same `ETag` and `Content-Location`. The second carries `Idempotent-Replayed: true`.

## Relationships
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effect. Its shared `afterEach` checks every answer against the spec. A write whose operation declares `ETag` must send it, and one that sends an undeclared `ETag` fails.
- `tests/support/etag-answers.ts`: provides `EDITS` (per-resource PATCH bodies), `post`, `taggedWrites` and the `Door` type.
- `tests/support/http.ts` and `tests/support/api.ts`: provide `api()` and `authenticateAs('admin')`, used to issue requests.
- `tests/support/setup-test-db.ts`: `setupTestDb()` prepares the test database.
- `src/modules/products/tests/factories.ts`: `createProduct`.
- `src/modules/orders/tests/factories.ts`: `createOrder` and `toOrderItem`.
- `src/types/index.ts`: `OrderStatus` (`canceled`, `paid`) used to seed order states.

## Notes
- The `walk` checks guard against passing vacuously: they assert that `versioned` is larger than 3 and that at least one POST write is seen.
- Edits to orders and products are held elsewhere: `tests/integration/conditional-writes.test.ts` covers a PATCH's own answer, and the cart module's contract test covers checkout.
- Setup differs per door. A product restore first deletes the product. An order restore needs a `canceled` order before it can be deleted. `process` and `override-status` need a `paid` order.
