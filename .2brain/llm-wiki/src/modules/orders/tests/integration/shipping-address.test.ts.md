---
source: src/modules/orders/tests/integration/shipping-address.test.ts
source_sha256: d91ca228f967b8cb1c8f3100b0200d15402f0dc1d88a2b8c2a93cf629f965f0e
context_sha256: a94087b202061dac24ac8a786d00607e701546190e3c688c7afaf114c4d2c247
generated_at: 2026-12-14T13:34:15.106385+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/shipping-address.test.ts

## Purpose
Integration tests for `PUT /orders/{id}/shipping-address`, which lets staff correct where an order's unsent units ship. The suite covers the replacement (stored encrypted), what the timeline and audit log record (who, never what), when the correction is allowed, and the supported-country check. It is linked to `docs/modules/orders.md#correcting-the-shipping-address`.

## Key elements
- `BEFORE` / `AFTER`: the original address (country `IT`, London) and the corrected one (new `street` and `zip`).
- `seedPaidOrder(status = OrderStatus.paid)`: creates a buyer, a product, and an order shipping to `BEFORE`. It returns `{ order, buyer }`, where `buyer` is the buyer's bearer token.
- `jest.mock` of `@infrastructure/observability/audit`: replaces the module with `auditPortMock()` from `@tests/ports`.
- `setupTestDb()`: sets up the test database.
- Test cases:
  - **Replace and timeline:** staff get 200 and the new address. The raw stored document does not contain the plaintext street. The timeline contains `address_corrected` but no address text.
  - **Audit:** exactly one `ADMIN_ORDER_ADDRESS_CORRECTED` event is emitted. It has `targetType: 'order'` and the order id as `targetId`, and it contains no address text.
  - **Buyer view:** the buyer sees the new address on the order. The buyer's timeline has no `address_corrected` row.
  - **`actions.correctAddress`:** it is `true` for staff. Once `fulfillment.shipped` is true and `remaining` is 0, it is `false` and the PUT returns 409 `ORDER_ADDRESS_LOCKED`.
  - **Partly shipped:** the PUT returns 200 while `remaining` is 1, and 409 once `remaining` is 0.
  - **Unsupported country:** `US` returns 422 `ORDER_SHIP_TO_COUNTRY_NOT_SUPPORTED`, and the stored address is unchanged.
  - **No address on the order:** the PUT returns 409.
  - **Access:** the buyer gets 403, and an unknown order id gets 404.
  - **Validation:** an incomplete address, or an empty `street`, returns 422.

## Relationships
- `tests/support/http.ts` supplies `api`, `authenticateAs` and `authenticateAsRole` for requests and for the buyer and admin identities.
- `tests/support/setup-test-db.ts` supplies `setupTestDb`.
- `tests/support/ports.ts` supplies `auditPortMock` (used in the module mock) and `observePort` (spies on `emitAuditEvent`).
- `src/infrastructure/observability/audit.ts` is the port that is mocked. The audit test reads the events passed to `emitAuditEvent`.
- `src/modules/orders/audit.ts` supplies `ordersAuditActions`, used to filter for the correction event.
- `src/modules/orders/model.ts` supplies `orderModel`, used to read the raw stored document and to set `fulfillment` state directly.
- `src/modules/orders/tests/factories.ts` supplies `createOrder` and `toOrderItem`.
- `src/modules/products/tests/factories.ts` supplies `createProduct`.
- `src/types/index.ts` supplies `OrderStatus`.
- `tests/support/api.ts` is a neighbor in the graph, but this file does not import it directly.

## Notes
- The file imports from `@tests/http`, `@tests/ports` and `@tests/setup-test-db`, while the graph lists these under `tests/support/`. They are probably path aliases, but the file doesn't say so.
- The audit port is replaced rather than spied on. The inline comment points to `tests/support/ports.ts` for the reason.
- Fulfillment state is set by writing straight to `orderModel`, not through the API.
- The two doc comments on `BEFORE` and `AFTER` are identical ("The address the order is placed with"), but `AFTER` is the corrected address.
- The "no shipping address" test creates the order without a `shippingAddress`.
