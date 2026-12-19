---
source: src/modules/orders/services/crud.ts
source_sha256: 3ef805638bce2c74471e9d3115475983dc1e8a53ff4096421da07fd8e3544095
context_sha256: 0cfb849a99238736233b688011eb0d30083ddfed61630d1effe2de4fcef9914c
generated_at: 2026-12-19T11:45:12.060493+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/crud.ts

## Purpose
Admin-side write path for orders: creating an order and amending it (email only). `create` validates the request, resolves the buyer and products, and delegates the actual write to `placeOrder`. Reads, deletes and cancellation live in sibling files (`./read`, `./remove`, `./cancel`).

## Key elements
- **`create(userId, email, requestedItems, context)`**: async. Returns `ResponseSuccess<OrderDocument>` (201) or a `ResponseReject`. In order, it:
  1. Merges lines for the same product, adding quantities (`mergeSameProduct`).
  2. Checks the operator's line-count and per-line quantity limits (`lineLimitRefusal`, 422 `ORDER_LINE_LIMIT_EXCEEDED`).
  3. Looks up the buyer if `userId` is given. A missing buyer returns 404. A buyer with `deletedAt` set returns 409 `ORDER_BUYER_UNAVAILABLE`. No `userId` means a walk-in order.
  4. Uses the buyer's stored locale for the snapshot, or `getDefaultLocale()` for a walk-in.
  5. Resolves each product through `productService.findByIdRawScoped`, scoped by `productService.callerScope(context.caller)`.
  6. Rejects removed products (`deletedAt`) with 409 `ORDER_PRODUCT_UNAVAILABLE`, listing every product id.
  7. Calls `placeOrder` and maps its failure reasons to rejects. `no-lines` gives 422. `product-missing` gives 404. `tax-rate-missing` gives 409 `ORDER_TAX_RATE_MISSING`. The remaining case (stock shortfall) gives 409 `ORDER_INSUFFICIENT_STOCK`. A `superseded` outcome throws.
  8. Calls `recordCreated` and returns 201.
- **`recordCreated(order, context)`**: exported. Records the `ORDER_CREATED` audit entry and emits the `ORDER_CREATED` analytics event. It does not emit the `ORDER_CREATED` event that `placeOrder` owns. The audit records the buyer's real role, with no override. The comments say it is shared with the customer checkout in `@modules/cart`.
- **`update(order, data)`**: exported, marked `@internal`. Sets `order.email` if provided, saves through `orderRepository.save`, and returns success. `status` is not part of `UpdateOrderByIdRequest`.
- **`updateById(id, data, context)`**: loads the order (404 `orders.not-found` if missing, returned rather than thrown), computes audit metadata, calls `update`, and on success records an `ORDER_UPDATED` audit.
- **Private helpers**: `lineLimitRefusal`, `mergeSameProduct`, `resolveItemProducts`.

## Relationships
- **`./place`**: `placeOrder` does the write, freeze, invoice allocation and stock hold. `create` passes no payment method or shipping, and no `commitWith` step.
- **`../repository`**: `orderRepository` is used to persist the order (`update` calls `.save`) and to load it in `updateById`.
- **`../config`**: `maxAdminOrderLines` and `maxAdminOrderLineQuantity` supply the operator limits.
- **`../model`**: `OrderDocument` type.
- **`../audit` and `../analytics`**: `ordersAuditActions` and `ordersAnalyticsEvents` constants.
- **`@infrastructure/observability/*`**: `recordAudit`, `auditChanges`, `emitAnalyticsEvent` and `buildAnalyticsBase`.
- **`@infrastructure/http/response`**: `generateSuccess`, `generateReject` and the response types.
- **`@infrastructure/i18n`** (`index`, with the catalog and context behind it): `t` for messages and `getDefaultLocale`.
- **`@modules/products` and `@modules/users`**: `productService` and `userService`.
- **`./index`**: the services barrel, which presumably exposes these functions.
- **`src/modules/delivery/tests/unit/fulfillment.test.ts`**: a related test file. Nothing in this file shows how it uses `crud.ts`.

## Notes
- `create` is `async` so malformed input such as a bad `userId` surfaces as a rejected promise. It uses flat `await`s because each step depends on the last.
- The snapshot locale comes from the buyer, not `context.locale`, because an admin may place an order for someone else.
- Staff may sell hidden or off-sale products, but not removed ones.
- `updateById` reads the audit diff before `update` mutates the document. `email` is audited by name only, not by value, as personal data.
- Callers editing an order should use `updateById`, not `update`, so the audit row is not skipped.
