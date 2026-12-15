---
source: src/modules/delivery/tests/integration/ship-actions-parity.test.ts
source_sha256: e83486c75cf5d16c55f7f0fa42cb89b8567220f95b468d3c1e0f628be1e6ba76
context_sha256: 451eb90979e4d6acd2c9930d094c5ad90faae1ec16d82adea654df7c1ed0af43
generated_at: 2026-12-14T12:36:42.316581+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/integration/ship-actions-parity.test.ts

## Purpose
An integration test that checks the `ship` flag in `FulfillmentOrderActions` against what the real ship endpoint does. For every combination of staff role and order status, a ship request must be accepted exactly when the advertised `actions.ship` is true. This keeps the UI-facing permission hint and the server's actual enforcement from drifting apart.

## Key elements
- `ROLES`: `admin`, `manager`, `warehouse`, `support`. These are staff roles that differ in `update:Shipment` and `start:Shipment`.
- `STATUSES`: `pending`, `paid`, `processing`, `canceled` (from `OrderStatus`).
- `accepted(response)`: returns true for a 2xx HTTP status.
- The single test, "for every role and every status", does the following:
  - Signs in a customer as order owner and one user per role.
  - For each status × role, creates a fresh product and a `paid` order, then reads its fulfillment order with `fulfillmentOrdersOf`.
  - Forces the status under test with `forceOrderStatus` unless it is `paid`.
  - Fetches `GET /orders/:id/fulfillment-orders` as the staff user and reads `items[0].actions.ship`, defaulting to `false`.
  - Posts `POST /delivery/fulfillment-orders/:id/shipments` with a random `Idempotency-Key` and an empty body, then compares the outcome to `ship`.
  - Collects mismatches as `"<role> on <status>: ship X, door Y"` strings and asserts the list is empty.
  - Also asserts `shippedFromPaid === 2`.

## Relationships
- `tests/support/setup-test-db.ts`: `setupTestDb()` sets up the test database.
- `tests/support/checkout-modules.ts`: `registerCheckoutModules([])` runs in `beforeEach` with no extra modules.
- `tests/support/http.ts`: provides `api()` (HTTP client) and `authenticateAsRole()` (returns `user` and `bearer`).
- `src/modules/products/tests/factories.ts`: `createProduct`.
- `src/modules/orders/tests/factories.ts`: `createOrder`, `forceOrderStatus`, `toOrderItem`.
- `src/modules/delivery/tests/factories.ts`: `fulfillmentOrdersOf`.
- `src/types/index.ts`: `OrderStatus` and the `FulfillmentOrder` type.
- `tests/support/api.ts` is listed as a graph neighbor, but this file does not import it directly.

## Notes
- Each case builds its own order, because the shipment endpoint writes and cases would otherwise interfere.
- Orders are always created as `paid` so that the payment generates fulfillment orders. `pending` and `canceled` orders therefore still carry one, because the status is forced afterwards.
- Shipping from `paid` needs both `update:Shipment` and `start:Shipment`.
- The `shippedFromPaid === 2` check guards against a vacuous pass, where `ship` and the endpoint both refuse everything. Per the comment, admin and warehouse must ship from `paid`.
