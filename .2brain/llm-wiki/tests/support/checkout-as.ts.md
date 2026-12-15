---
source: tests/support/checkout-as.ts
source_sha256: a8eb4742da4232aab450ff5e8e281f1bd3b565cc8e0431d5a5933a6af01b74ac
context_sha256: 6c859fd93e5105ec5992fc34ae5c65a269c43649348fe2fb193d69097e7205e3
generated_at: 2026-12-14T15:58:22.628768+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/checkout-as.ts

## Purpose
Test helper that performs `POST /cart/checkout` the way a real client does: it reads the cart's current total and sends it back as `expectedTotal`. The contract requires that field, so specs not focused on the price check use this helper instead of writing the request body by hand each time.

## Key elements
- `ShownTotal` (interface): the total as a cart screen would show it, with `amount` (decimal text such as `"19.90"`, never a number) and `currency` (ISO 4217 code).
- `shownTotal(bearer)`: calls `GET /cart` with the shopper's `Authorization` header and returns `{ amount, currency }` taken from `summary.totalPrice` and `summary.currency` in the response body.
- `checkoutAs(bearer, body = {}, headers = {})`: calls `shownTotal`, then posts to `/cart/checkout` with `{ expectedTotal: <shown total>, ...body }` and any extra headers (e.g. an `Idempotency-Key`). Returns the HTTP response.

## Relationships
- Imports `api` from `@tests/http` (`tests/support/http.ts`) to issue both the `GET /cart` and `POST /cart/checkout` requests.
- Neighbors in the graph are cart, account, contract, integration, concurrency, and journey specs. These are its consumers, and they call `checkoutAs` / `shownTotal` to check out without spelling out the body. The checkout-expected-total spec, which is about the price check, is among them.
- `tests/support/api.ts` and `tests/support/journey-orders.ts` sit alongside it as related support files. Nothing in this file shows how they interact with it.

## Notes
- Because of the `...body` spread, passing `expectedTotal` in `body` overrides the shown total. This is how a spec can send a wrong or stale value on purpose.
- `checkoutAs` makes an extra `GET /cart` request on every call. The total it sends is whatever the cart shows at that moment.
- The `// requires-module: cart` marker declares that the cart module must be present for this helper.
