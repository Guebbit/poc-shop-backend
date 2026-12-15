---
source: src/modules/orders/services/crud.ts
source_sha256: 3d0437b57415fab2ce549f745b371f2048a3895304d8859b75e7ed4a8f18935a
context_sha256: 32e08e0a1b309999cd00270fcdd290f8a521e3b0c580e87b9b9d72b06eba8306
generated_at: 2026-12-14T13:25:18.986729+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/crud.ts

## Purpose
Admin-side write operations for orders: creating an order and amending one. `create` validates the buyer and products, then delegates the actual write to `placeOrder` (`./place`). It also exports `recordCreated`, which is shared with the customer checkout path. Reads, deletes and cancellation live in other files (`./read`, `./remove`, `./cancel`).

## Key elements
- **`create(userId, email, items, context)`**: async. Builds an order from `{ productId, quantity }` items and returns `ResponseSuccess<OrderDocument>` (201) or a `ResponseReject`. Steps, in order:
  1. Apply operator line limits (422 if exceeded).
  2. If `userId` is given, load the buyer via `userService.getById` (404 if missing, 409 `ORDER_BUYER_UNAVAILABLE` if the account has `deletedAt`). A missing `userId` means a walk-in order.
  3. Use the buyer's stored locale for the snapshot, or the default locale for a walk-in.
  4. Resolve each product through `productService.findByIdRawScoped`, scoped by `productService.callerScope(context.caller)`.
  5. Refuse with 409 `ORDER_PRODUCT_UNAVAILABLE` if any product is removed (`deletedAt`). The response lists every affected product id.
  6. Call `placeOrder` and map its failure reasons: `no-lines` gives 422, `product-missing` gives 404, and anything else (insufficient stock) gives 409 `ORDER_INSUFFICIENT_STOCK` with per-line `shortfalls`. A `superseded` outcome throws.
  7. Call `recordCreated`.
- **`recordCreated(order, context)`**: exported. Records the `ORDER_CREATED` audit entry and emits the `ORDER_CREATED` analytics event. It does nothing else.
- **`update(order, data)`**: the raw write. It sets `email` only, then saves through the order repository. Marked `@internal`.
- **`updateById(id, data, context)`**: loads the order (404 if missing), computes audit metadata with `auditChanges` before the mutation, calls `update`, and records an `ORDER_UPDATED` audit entry on success.
- **`lineLimitRefusal` (private)**: checks the item count and per-line quantity against `maxAdminOrderLines()` and `maxAdminOrderLineQuantity()`. It returns a 422 `ORDER_LINE_LIMIT_EXCEEDED` reject with a localized message, or `undefined`.
- **`resolveItemProducts` (private)**: pairs each item with its scoped product lookup via `Promise.all`.

## Relationships
- **`src/modules/orders/services/place.ts`**: `create` delegates the write, snapshot freeze, invoice allocation and stock hold to `placeOrder`. This door passes no payment method, shipping or `commitWith` step.
- **`src/modules/orders/repository.ts`**: `orderRepository` is used to find an order by id and to save it.
- **`src/modules/orders/config.ts`**: supplies the operator limits `maxAdminOrderLines` and `maxAdminOrderLineQuantity`.
- **`src/modules/orders/model.ts`**: the source of the `OrderDocument` type.
- **`src/modules/orders/audit.ts` and `src/modules/orders/analytics.ts`**: the action and event constants (`ordersAuditActions`, `ordersAnalyticsEvents`).
- **`src/infrastructure/observability/audit.ts`, `src/infrastructure/observability/audit-changes.ts` and `src/infrastructure/observability/analytics/index.ts`**: `recordAudit`, `auditChanges`, and `emitAnalyticsEvent` with `buildAnalyticsBase`.
- **`src/infrastructure/http/response.ts`**: `generateSuccess` and `generateReject` build all return values.
- **`src/infrastructure/i18n/index.ts`**: `t` for messages and `getDefaultLocale` for walk-in orders.
- **`@modules/products` and `@modules/users`**: product lookup and buyer lookup.
- **`@modules/cart`** (by its doc comment): its `orderConfirm` calls `recordCreated`.
- **`src/modules/orders/services/index.ts`** and **`src/modules/orders/tests/integration/service-crud.test.ts`**: these are the file's neighbors in the graph. The file itself doesn't show how they use it.

## Notes
- `create` is `async` so a malformed `userId` surfaces as a rejected promise rather than a synchronous throw.
- `recordCreated` covers audit and analytics only. The `ORDER_CREATED` event that webhooks hear is emitted by `placeOrder`.
- The audit records the buyer's real role. An admin placing their own order is audited as `admin`.
- The snapshot locale comes from the buyer, not `context.locale`, because an admin may be placing the order for someone else.
- Product lookups are scoped to what the caller may see, so a product outside that scope returns a plain 404.
- Staff may sell hidden or off-sale products. Only removed products are refused.
- `update` changes `email` only. `UpdateOrderByIdRequest` has no `status`, so there is no admin status change here.
- `updateById` audits `email` by name only, not by value, because it is personal data. The audit metadata is computed before `update` mutates the document.
- `updateById` returns the 404 rather than throwing it, so a miss can be told apart from a database error.
- Code that edits an order should go through `updateById` rather than `update`, so the audit row is always written.
