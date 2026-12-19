---
source: tests/support/checkout-as.ts
source_sha256: e5d3c49846817c31b95dc41469c805319df93966e95586660f4dcf926e7eaf06
context_sha256: d417c06c01ef1fa3509733992da280706e3f03e740efdf83571bb4a55797892f
generated_at: 2026-12-19T12:39:32.858686+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/checkout-as.ts

## Purpose
Test helper that performs `POST /cart/checkout` the way a real client does: it reads the cart's shown total and sends it back as `expectedTotal`. The contract requires that field, so specs that aren't testing the price check use this helper instead of building the body by hand. It requires the `cart` and `tax-rules` modules.

## Key elements
- `ShownTotal` (interface): the total as a client would display it. `amount` is decimal text (e.g. `"19.90"`, never a number) and `currency` is an ISO 4217 code.
- `shownTotal(bearer)`: calls `GET /cart` with the shopper's `Authorization` value. It returns `{ amount, currency }` taken from `summary.totalPrice` and `summary.currency` in the response body.
- `checkoutAs(bearer, body = {}, headers = {})`: seeds the starting tax rates, then POSTs `/cart/checkout`. It sets the `Authorization` header plus any extra headers, such as `Idempotency-Key`. The body is `{ expectedTotal: <shownTotal>, ...body }`. It returns the HTTP response.

## Relationships
- Uses `api()` from `tests/support/http.ts` to issue both requests.
- Uses `seedStartingRates` from `src/modules/tax-rules/tests/factories.ts`, because checkout refuses a class that has no tax rate.
- It is a shared support helper. The neighbor tests are cart, account and ownership contract tests, cart integration tests (expected total, terms version, totals), money reconciliation, cart and payment concurrency races, and the bought-returned-refunded journey. These are its consumers in the dependency graph. `tests/support/api.ts` and `tests/support/journey-orders.ts` sit alongside it in the graph.

## Notes
- Any `expectedTotal` in `body` overrides the shown one, because the spread comes last. Use this to test mismatched-total behavior.
- `seedStartingRates()` runs on every call and is a no-op once the rates exist.
- `shownTotal` is read before the POST is sent, so the cart must already exist and hold items in the state you want to check out.
