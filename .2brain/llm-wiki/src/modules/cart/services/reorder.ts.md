---
source: src/modules/cart/services/reorder.ts
source_sha256: 0f49faa73c679b09f4d5c6d98cff2e93ddda89d9e6c49f707397028ad2d9a4a8
context_sha256: 8915c91984b229b00892fac01c4ce7025b8e7241641a550665d3285a541942ec
generated_at: 2026-12-14T12:21:59.580877+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/services/reorder.ts

## Purpose
Implements "reorder": copying the lines of a past order back into the caller's cart. It lives in the cart module rather than orders because the cart is what gets written and the order is only read. This matches the declared `cart → orders` dependency direction and avoids a cycle that an orders-owned `/orders/{id}/reorder` route would create.

## Key elements
- `reorderIntoCart(authContext, orderId, context)` is the only export. It returns `Promise<ResponseSuccess<MergeResult> | ResponseReject>`.
  - It loads the order with `orderService.getById(orderId, orderService.ownLiveScope(userId))`. A missing order gives a 404 with the message `cart.reorder.order-not-found`.
  - It maps `order.items` to `{ productId, quantity }` and passes them to `mergeLines`.
  - If no line could be added, it rejects with 409. Every line counts as unaddable when its reason is `removed` or `cart_full`.
    - If any line was `cart_full`, it returns `lineLimitReached()`, which is the `CART_LINE_LIMIT_REACHED` error.
    - Otherwise it returns a reject with the "reorder unavailable" error code and the message `cart.reorder.unavailable`.
  - Otherwise it returns 200 with `{ cart, lines, warnings? }`. The cart is rendered by `toCartView`, and `warnings` is included only when it is non-empty.
  - Database errors are converted with `rejectDatabaseEnvelope('cart', error)`.
  - On success it records an audit entry and emits an analytics event, both carrying `order_id`.

## Relationships
- `./merge`: `mergeLines` does the actual cart write and produces the per-line report (`removed`, `capped`, `cart_full`). Reorder reuses the merge rule so the two flows cannot disagree. `MergeResult` is the success payload type.
- `./items`: `lineLimitReached()` supplies the full-cart rejection.
- `./view`: `toCartView` builds the cart view in the response.
- `@modules/orders` (`orderService`): supplies the order read and `ownLiveScope`. The cart module depends on orders, not the other way round.
- `../audit` and `../analytics`: supply the cart audit action and cart analytics event constants for reorder. They are used through `recordAudit` (`infrastructure/observability/audit`) and `emitAnalyticsEvent` / `buildAnalyticsBase` (`infrastructure/observability/analytics`).
- `infrastructure/http/response` and `infrastructure/http/errors`: provide `generateSuccess`, `generateReject` and `rejectDatabaseEnvelope`.
- `infrastructure/i18n`: `t()` supplies the user-facing messages.

## Notes
- Scope is `ownLiveScope(userId)`, deliberately not `callerScope`. `callerScope` is a role-based read boundary, so an admin could otherwise refill their cart from another user's order. `ownLiveScope` also excludes soft-deleted orders (`deletedAt: null`).
- Per-line problems (removed product, quantity capped, cart full) are not failures. Unlike `upsertCartItem` in `./items`, they only appear in the `lines` report of a 200 response. A 409 happens only when nothing at all could be added.
- Audit and analytics run only when the result is a success. This includes the case where some lines were dropped.
- A missing order and an order the caller does not own both give the same 404.
