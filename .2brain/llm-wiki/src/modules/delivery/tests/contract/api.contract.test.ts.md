---
source: src/modules/delivery/tests/contract/api.contract.test.ts
source_sha256: 592ab452843321f6a9d91d8db9913961ec9f14732f65ad87b58766bbd5d1e1fa
context_sha256: bf97955a90a1e4243019a4129beb6f3099ac58b07a76affe3af937fb56140ce5
generated_at: 2026-12-14T12:34:53.735376+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/delivery` routes, run over real HTTP. Importing `@tests/contract` makes every response get checked against the API spec automatically. The file covers ten routes for three audiences: the methods list is public, the fulfillment read belongs to the order's owner, and the write routes are for staff. It checks that each contract branch is reached over HTTP. The business rules of each action are tested in the unit and integration suites.

## Key elements
- `setupTestDb()` — called at module level to set up the test database.
- `authenticateWithShipment()` — helper that logs in a customer whose processing order has already been shipped (one shipment, 1 of 1 unit, tracking code `TRK-CONTRACT1`). It returns `{ bearer, order }`.
- `adminWithOrder(quantity, extras)` — helper that logs in an admin who owns a processing order. It returns the bearer token, `orderId`, `fulfillmentOrderId` and `productId`.
- `describe('GET /delivery/methods')` — checks the following:
  - The list is available without authentication.
  - A `?weight=` query string does not filter it. `standard` and `express` are both still returned.
  - Every method carries the currency `EUR`.
- `describe('GET /orders/{id}/fulfillment-orders and /shipments')` — checks the following:
  - The owner sees both lists. Shipment `actions` are all `false` for the buyer.
  - An unpaid order returns `{ items: [] }`.
  - Staff see action flags and the hold note, for example `release: true` on a held order.
  - The buyer sees `on_hold` but never `holdNote`.
  - A request with no token gets 401. A malformed id gets 404.
- `describe('POST /orders/{orderId}/process')` — a paid order moves to `processing` and its fulfillment orders are created. An unpaid order gets 409 `ORDER_NOT_PAID`.
- `describe('POST /delivery/fulfillment-orders/{id}/shipments')` — checks the following:
  - A shipment returns 201 with a `Location: /delivery/shipments/{id}` header, and the order moves to `shipped`.
  - Shipping only named lines leaves the order `processing`, and the order read shows `fulfillmentStatus: 'partially_fulfilled'`.
  - Product ids are matched case-insensitively.
  - Requests send an `Idempotency-Key` header (`randomUUID()`).
- The file also exercises `POST /delivery/fulfillment-orders/{id}/hold`, used as setup in the read tests. The file shown here does not cover the remaining routes.

## Relationships
- `@tests/http` (`tests/support/http.ts`) provides `api`, `authenticateAs`, `authenticateAsRole`, `bearerForCookie` and `loginCompleting`. Only `api` and `authenticateAs` are used in the visible portion.
- `@tests/contract` (`tests/support/contract.ts`) is imported for its side effect of validating responses against the spec.
- `@tests/setup-test-db` provides `setupTestDb`.
- `@tests/ids` (`MISSING_ID`), `@tests/cookies` (`setCookie`) and `@tests/clock` (`freezeDate`, `advanceDate`) are imported for use in tests.
- The test data factories are:
  - `@modules/users/tests/factories` (`createAdminUser`, `PLAIN_PASSWORD`)
  - `@modules/products/tests/factories` (`createProduct`)
  - `@modules/orders/tests/factories` (`createOrder`, `forceOrderStatus`, `readOrder`, `toOrderItem`)
  - `@modules/delivery/tests/factories` (`fulfillmentOrdersOf`, `paidBackorderOrder`, `paidPreorderOrder`, `shipEverything`, `shipmentsOf`)
- `@kernel/config` provides `reauthWindowSeconds`.
- `@types` provides `OrderStatus`.
- `@modules/shop` provides `shopDayOf`.
- Some of these imports (`MISSING_ID`, `paidBackorderOrder`, `shopDayOf` and others) are not used in the visible portion. They are presumably used later in the file.

## Notes
- Contract validation happens implicitly through the `@tests/contract` import. Individual tests do not assert against the spec.
- Orders are created directly through factories with a forced status such as `processing` or `paid`. Tests do not walk the real checkout flow.
- The case-insensitivity test first asserts that `productId.toUpperCase()` differs from the original id. This guards against ids with no letters, which would make the test meaningless.
