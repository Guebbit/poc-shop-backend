---
source: src/modules/wishlist/service.ts
generated_at: 2026-12-14T15:05:31.249455+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/service.ts

## Purpose
Business-logic layer for the wishlist module. It reads, adds, removes and moves saved products, and cleans up lists when users or products are deleted. Every endpoint answers with the same ids-only view (`{ items: [{ productId }] }`), so the client renders from its own product store.

## Key elements
- `wishlistService`: the module's single exported object. Controllers and sibling modules call through it, never the bare functions.
- `get(userId)`: returns the presented wishlist. A missing list and an empty list are the same state: an empty view, never a 404.
- `exportLines(userId)`: returns the saved `{ productId }` lines as stored, for the personal-data export. It carries no availability.
- `add(userId, productId, context)`:
  - Requires the product to be publicly visible (`productService.findPublicById`), otherwise 404.
  - Adding an already-saved product is idempotent: it returns 200 and fires no second analytics event.
  - Returns 409 `WISHLIST_LIMIT_REACHED` when a new product would exceed the list cap (`NODE_WISHLIST_MAX`).
  - Emits `WISHLIST_ITEM_ADDED` only when the line was newly added.
- `remove(userId, productId, context)`: returns 404 if the line is absent, so a client with a stale view finds out. Otherwise it emits `WISHLIST_ITEM_REMOVED`.
- `moveToCart(userId, productId, context)`: moves a saved product into the cart. See Notes for the flow.
- `removeByUserId(userId, session)`: the `personalData.erase` hook. It deletes the user's wishlist inside the caller's hard-delete transaction.
- `removeByProductId(productId, titles)`: removes the product from every list. If any list held it, it emits the `WISHLIST_ITEMS_REMOVED` domain event with `{ userIds, productId, titles }`. Nothing is emitted when no list held it.

## Relationships
- **`./repository` and `./presenter`** (imported here, not in the neighbor list): the repository does all persistence (`findByUserId`, `addLine`, `removeLine`, `deleteByUserId`, `removeProductFromAll`). The presenter builds `WishlistView` and extracts saved ids.
- **`src/modules/products/index.ts`**: exposes `productService`, whose `findPublicById` is the visibility check in `add`.
- **`src/modules/cart/index.ts`**: exposes `cartService`, whose `addItemById` is how `moveToCart` delegates the "may this go in a cart" rule to the cart.
- **`src/infrastructure/http/response.ts`**: `generateSuccess` and `generateReject` build the response envelopes.
- **`src/infrastructure/i18n/index.ts`**: `t` supplies localized error messages.
- **`src/infrastructure/observability/analytics/index.ts`** and **`src/modules/wishlist/analytics.ts`**: `emitAnalyticsEvent` and `buildAnalyticsBase`, plus the `wishlistAnalyticsEvents` names.
- **`src/kernel/events.ts`**: `emitDomainEvent`, used for `WISHLIST_ITEMS_REMOVED`.
- **Callers**: `src/modules/wishlist/controllers/get-wishlist.ts` and `src/modules/wishlist/controllers/delete-wishlist-item.ts` call into the service. The cart integration test (`product-restored-meanwhile`), the delivery fulfillment test and the shop-tasks notices test also touch the wishlist.
- The file's comments reference a `module.ts` manifest (not shown) that wires `removeByUserId` as the erase hook and `removeByProductId` as a product-deletion subscription.

## Notes
- `moveToCart` writes to the cart first and removes the wishlist line second, deliberately. If the cart write fails, the line stays saved and the user can retry. The reverse order could drop the line and then fail to add it, which the shopper cannot repair.
- When the cart add fails:
  - `CART_QUANTITY_LIMIT` (422) and `CART_LINE_LIMIT_REACHED` (409) pass through unchanged.
  - Any other failure becomes this module's 404 `wishlist.product-not-found`. The line stays saved.
- If the cart add succeeds but returns `warnings` (nothing was actually added), the product stays saved. The call returns 200 with the warnings attached to the view.
- `moveToCart` returns 404 if the product is not in the user's list before it touches the cart.
- Mutating operations take a `CallerContext`, used only to build the analytics base.
- Product visibility and cart eligibility are not re-derived here. They are delegated to the products and cart services.
