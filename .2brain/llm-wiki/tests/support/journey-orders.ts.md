---
source: tests/support/journey-orders.ts
source_sha256: 8b7da63882872248fbd70b12045f11d2de28bdc1cbe8e66000637de762be9cb2
context_sha256: 44e7cb5fe28df10574362c6c8b978c8e76646fa7093d70c16eed5ecfa4b8754f
generated_at: 2026-12-14T16:02:03.475858+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/journey-orders.ts

## Purpose
Shared shop steps for integration "journey" tests, written as an API client would take them: create a shopper with an address, fill a basket and check out into an order, and open and confirm a card payment as two separate calls so a journey can act between them. It also has read helpers for orders, payments, stock and the inventory ledger.

## Key elements
- `BasketLine` – interface `{ productId, quantity }` for one basket line.
- `newShopper()` – creates a verified `customer` user with a unique email and username (`shopper<N>@journeys.example.com`), gives them an address, logs them in, and returns `{ user, email, bearer }`.
- `placeOrder(bearer, lines, body?)` – posts each line to `/cart/items`, sets the shipping method to `standard` via `PUT /cart/shipping-method`, then checks out through `checkoutAs`. Returns the parsed `Checkout201Response`. The `body` argument carries extra checkout fields such as `paymentMethod`; the doc comment says payment defaults to `card`.
- `openIntent(bearer, orderId)` – `POST /payments`. Returns the parsed payment. The provider reference is `fake_pi_<id>`.
- `confirmCard(bearer, paymentId, paymentMethodRef = 'pm_card_visa')` – `POST /payments/:id/confirm`. Returns the **raw response** so journeys can assert on refusals.
- `payByCard(bearer, orderId)` – `openIntent` followed by `confirmCard`. Returns the parsed `ConfirmPayment200Response`.
- `orderOf(bearer, orderId)` – `GET /orders/:id`, parsed as `GetOrderById200Response`.
- `paymentOf(bearer, orderId)` – the first item of `GET /orders/:id/payments`, read as staff.
- `stockOf(bearer, productId)` – `{ onHand, reserved }` from `GET /inventory/levels/:productId`.
- `ledgerOf(bearer, productId)` – the `reason` of each stock movement for the product, newest first, from `GET /inventory/movements`.

## Relationships
- `tests/support/http.ts` supplies `api()` (the request client) and `loginBearer()`.
- `tests/support/body-of.ts` supplies `bodyOf`, which parses responses against the Zod response schemas this file imports.
- `tests/support/checkout-as.ts` supplies `checkoutAs`, used by `placeOrder`.
- `src/modules/users/tests/factories.ts` supplies `createUser`, and `src/modules/addresses/tests/factories.ts` supplies `giveAddress`. Both are used by `newShopper`.
- The six journey tests (`a-receiver-that-stays-down`, `an-integrator-start-to-finish`, `bought-returned-refunded`, `quiet-for-three-years`, `the-hold-that-was-never-paid`, `the-provider-disagrees`) are the consumers of these helpers.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- The module-level `shoppers` counter keeps each shopper's address unique, because the outbox is shared by the whole process. This lets a journey count the mail that reached one shopper.
- The file is tagged `requires-module: orders, payments, inventory, products`.
- `paymentOf`, `stockOf` and `ledgerOf` take a staff bearer, not the shopper's. `orderOf` takes whichever caller's bearer should read the order.
- `placeOrder` always uses the shipping method id `standard`.
