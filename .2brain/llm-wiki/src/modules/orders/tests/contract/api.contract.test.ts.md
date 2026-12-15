---
source: src/modules/orders/tests/contract/api.contract.test.ts
source_sha256: 65b8c55be73880baa49a5138f35313ca04a53fa4400cca98f12792e8e1c17bfc
context_sha256: c4ba3a1245633eadd51541ea218ac1c722342d54b1cd37b8f0078ecc527b2698
generated_at: 2026-12-14T13:27:44.183624+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/contract/api.contract.test.ts

## Purpose
HTTP-level contract tests for the `/orders` resource. The suite exists because the list endpoint once returned `totalItems`/`totalQuantity`/`totalPrice` while `openapi.yaml` required a single `total`. `GET /orders/{id}` also answered a different shape per caller role. Neither bug was caught, because no test crossed HTTP. Both role branches of `getById` are asserted for that reason.

## Key elements
- **`seedOrderFor(user, status?)`**: local helper. It creates a product and an order with one line (quantity 2) via the factories. The download-scope suite belongs to `invoicing`, not this file.
- **`GET /orders — the filters it now publishes`**:
  - `status` narrows the list. The paid order is reached through `orderRepository.updateStatusIfIn(id, ['pending'], 'paid')`, not by writing the column directly.
  - A moderator's `userId` filter is honoured. The bug being pinned: `display:Order` is held by name, not through the scope wildcard, so the filter used to be dropped for moderators.
  - `id` is a batch filter. A repeated `userId` must still return 422, because `userId` and `productId` stayed scalar.
- **`GET /orders`**:
  - The admin list returns 200.
  - `deleted=only` is ignored for a customer.
  - List items expose the table fields and `actions`. They hide `email`, `userId`, `items`, `shippingAddress`, `billingAddress` and `notes`.
  - `deleted` absent returns live orders only. `only` returns soft-deleted orders. `include` returns both.
  - A customer's own list has the same shape.
  - The single-order read keeps `totalItems`, `totalQuantity` and `email`.
- **`GET /orders/{id}`**:
  - The unscoped path (admin) and the scoped path (user) each return 200.
  - A malformed id returns 404 for both roles, via `it.each`. `requireId` prevents the 422 that `databaseErrorInterpreter` would give a `BSONError` (see `get-order.ts`).
- **`POST /orders/{id}/cancel`**:
  - The owner can cancel a pending order.
  - An admin can cancel another user's order.
  - An admin can cancel an equal's (admin peer) order, because holding the key is the whole rule.
  - All three expect 200 and `status: 'canceled'` (the last case's assertion is cut off in the visible content).

## Relationships
- `@tests/contract`, imported for its side effects, plus `@tests/http` (`api`, `authenticateAs`, `authenticateAsRole`, `loginBearer`), `@tests/setup-test-db` (`setupTestDb()` is called at module level), and `@tests/clock` (`freezeDate`, `advanceDate`) come from `tests/support/`.
- The orders factories (`createOrder`, `toOrderItem`), `products/tests/factories` (`createProduct`) and `users/tests/factories` (`createUser`) seed the data.
- `../../model` provides `orderModel` and `orderEventModel`. `../../repository` provides `orderRepository`. `../../friends/payments` provides `markPaid`. `@infrastructure/persistence/create-repository` provides `toObjectId`. `@kernel/config` provides `reauthWindowSeconds`. `@types` provides `OrderStatus`.
- In the visible part, `loginBearer`, `orderModel`, `orderEventModel`, `toObjectId`, `markPaid`, `freezeDate`, `advanceDate` and `reauthWindowSeconds` are imported but not used. They are presumably used later in the file. `src/modules/orders/services/status.ts` and `tests/support/api.ts` are graph neighbors with no visible direct use.

## Notes
- Tests exercise real HTTP with bearer tokens, so authorization (role and scope) is part of what is verified, not just response shape.
- Several comments record the specific regression each test guards. Check them before changing or removing a test.
