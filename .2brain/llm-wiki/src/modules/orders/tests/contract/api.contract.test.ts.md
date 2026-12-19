---
source: src/modules/orders/tests/contract/api.contract.test.ts
source_sha256: 3051a23b8ee15cba78ac58ce7d7b515603341a05b87ae2fedb8144f6a157160f
context_sha256: 69d5a92d2d1ae6c099d53f174d80e0aff35b36f10924875c5d424df733af687c
generated_at: 2026-12-19T11:47:03.367371+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/contract/api.contract.test.ts

## Purpose
HTTP-level contract tests for the `/orders` resource. The suite exists because earlier drift went uncaught: the list endpoint returned `totalItems`/`totalQuantity`/`totalPrice` while `openapi.yaml` required a single `total`, and `GET /orders/{id}` answered a different shape per caller role. Both role branches of `getById` are therefore asserted.

## Key elements
- **`seedOrderFor(user, status?)`**: helper that creates a product and an order with one line of quantity 2, optionally with a given status.
- **`GET /orders — the filters it now publishes`**:
  - `status` narrows results. The test reaches `paid` through `orderRepository.updateStatusIfIn`, not by writing the column.
  - A moderator's `userId` filter is honoured. This pins a bug where `display:Order` is held by name, not through the scope wildcard, so the filter was silently dropped.
  - `id` works as a batch filter, while a repeated `userId` still returns 422 because it stayed scalar.
- **`GET /orders`**:
  - Contract match for an admin.
  - `deleted=only` is ignored for a customer, so the response is empty.
  - List items expose table fields such as `totalPrice`, `actions` and `orderNumber`. They omit `email`, `userId`, `items`, the addresses and `notes`.
  - The `deleted` flag behaves as follows: absent gives live orders only, `only` gives soft-deleted ones, and `include` gives both.
  - A customer's own list has the same shape.
  - The single-order read keeps `totalItems`, `totalQuantity` and `email`.
- **`GET /orders/{id}`**: contract match on the unscoped (admin) and scoped (user) paths. A malformed id returns 404 for both roles, via `it.each`. The tests cite `requireId` and `get-order.ts` as the reason it is not 422.
- **`POST /orders/{id}/cancel`**:
  - The owner can cancel a pending order and gets `status: 'canceled'`.
  - An admin can cancel another user's order.
  - An admin can cancel a peer admin's order.
  - The visible content ends partway through the peer-admin test.

## Relationships
- `@tests/contract` is imported for its side effects. `@tests/setup-test-db` provides `setupTestDb()`. `@tests/http` (`tests/support/http.ts`) provides `api`, `authenticateAs`, `authenticateAsRole` and `loginBearer`. `@tests/clock` (`tests/support/clock.ts`) provides `freezeDate` and `advanceDate`.
- The product, order, user and tax-rules factories (`src/modules/products/tests/factories.ts`, `src/modules/orders/tests/factories.ts`, `src/modules/users/tests/factories.ts`, `src/modules/tax-rules/tests/factories.ts`) seed data: `createProduct`, `createOrder`, `toOrderItem`, `createUser` and `seedStartingRates`. `seedStartingRates` runs in `beforeEach`.
- `../../repository` supplies `orderRepository`, used to move an order through a status transition. `../../model` supplies `orderModel` and `orderEventModel`. `toObjectId` comes from `src/infrastructure/persistence/create-repository.ts`.
- `../../friends/payments` supplies `markPaid`, and `OrderStatus` comes from `@types`. `reauthWindowSeconds` comes from `@kernel/config`. The visible portion does not use these imports, nor `loginBearer`, `freezeDate`, `advanceDate`, `orderModel`, `orderEventModel` or `toObjectId`. They are presumably used in the unseen part of the file.
- `src/modules/orders/services/status.ts` is listed as a neighbor, but no import of it is visible in the shown portion.

## Notes
- Several tests assert only `status === 200`. The `matches the contract` tests presumably rely on the `@tests/contract` import to validate responses against the OpenAPI spec, but the visible content does not show how.
- The download-scope suite for orders belongs to `invoicing`, not this file.
- `notes` is encrypted at rest, so it cannot be filtered on.
