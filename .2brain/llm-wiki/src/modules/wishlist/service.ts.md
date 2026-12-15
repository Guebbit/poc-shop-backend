---
source: src/modules/wishlist/service.ts
source_sha256: 84481cb3e58a1786aa73e21e0cd1a5b32d694826ff5915d3827b2a005880adcb
context_sha256: b0fc36a355efb850ca417dafcaf8355109b6fdd6aee0100c53ac24e857e25b90
generated_at: 2026-12-15T06:35:48.162640+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/service.ts

## Purpose
Business-logic layer for the wishlist module. It reads, adds, removes and moves saved products, and it cleans up wishlists when a user or product is deleted. Every endpoint answers with the same id-only view, `{ items: [{ productId }] }`. The file's single export is `wishlistService`, which controllers and sibling modules use instead of the bare functions.

## Key elements
- `get(userId)`: returns the presented wishlist. A missing wishlist gives an empty view, never a 404.
- `exportLines(userId)`: returns the saved `{ productId }` lines as stored, with no availability. It serves the personal-data export.
- `add(userId, productId, context)`:
  - Requires the product to exist and be publicly visible (`productService.findPublicById`), otherwise 404.
  - Returns 409 `WISHLIST_LIMIT_REACHED` when a new product would exceed `NODE_WISHLIST_MAX`.
  - Is idempotent. A repeated save returns 200 and emits no second `WISHLIST_ITEM_ADDED` analytics event.
- `remove(userId, productId, context)`: returns 404 if the line is absent, which matches the cart's remove. Otherwise it emits `WISHLIST_ITEM_REMOVED`.
- `moveToCart(userId, productId, context)`: the wishlist's exit path.
  - It returns 404 if the product isn't saved.
  - It calls `cartService.addItemById`, so the cart decides whether the product can be bought.
  - A cart reject with `CART_QUANTITY_LIMIT` or `CART_LINE_LIMIT_REACHED` passes through to the caller. Any other reject becomes this module's 404.
  - If the cart add returns warnings, the line stays saved and the warnings go into the presented view.
  - On success it removes the line and emits `WISHLIST_MOVED_TO_CART`.
- `removeByUserId(userId, session)`: the `personalData.erase` hook. It deletes the user's wishlists inside the caller's hard-delete transaction (`ClientSession`).
- `removeByProductId(productId, titles)`: strips a deleted product from all wishlists. If any lists held it, it emits the `WISHLIST_ITEMS_REMOVED` domain event with `{ userIds, productId, titles }`. If none did, it emits nothing.

## Relationships
- **Local modules:**
  - `./repository` does the persistence (`findByUserId`, `addLine`, `removeLine`, `removeProductFromAll`, `deleteByUserId`) and defines `WISHLIST_LIMIT_REACHED`.
  - `./presenter` builds `WishlistView` (`presentWishlist`, `savedProductIds`).
  - `./analytics` (`src/modules/wishlist/analytics.ts`) supplies `wishlistAnalyticsEvents`.
  - `./events` supplies `WISHLIST_ITEMS_REMOVED`.
- **Products:** imports `productService` from `src/modules/products` (the `products/services` index is also a neighbor) and uses it to validate a product before it is saved.
- **Cart:** imports `cartService` from `src/modules/cart` (the `cart/services` index is also a neighbor) and uses it for the move-to-cart step, where the cart decides whether the product can go in a cart. The cart integration test `product-restored-meanwhile.test.ts` is among the file's graph neighbors.
- **HTTP and i18n:** `generateSuccess` and `generateReject` from `src/infrastructure/http/response.ts` build the response envelopes. `t()` from `src/infrastructure/i18n` supplies the localized messages. `src/infrastructure/i18n/context.ts` is also a neighbor.
- **Observability and kernel:** `emitAnalyticsEvent` and `buildAnalyticsBase` from `src/infrastructure/observability/analytics` record analytics events. `emitDomainEvent` from `src/kernel/events.ts` announces `WISHLIST_ITEMS_REMOVED`.
- **Controllers:** `src/modules/wishlist/controllers/get-wishlist.ts` and `src/modules/wishlist/controllers/delete-wishlist-item.ts` are neighbors that call into the service.
- **Tests:** the delivery `fulfillment.test.ts` and shop-tasks `notices.test.ts` are also graph neighbors of this file.

## Notes
- `moveToCart` writes to the cart first and removes the wishlist line second, on purpose. If the cart write fails, the line is still saved and the shopper can retry. The reverse order could drop the line and then fail to add it, which the shopper cannot repair.
- The wishlist does not re-check whether a product is on sale when moving it. That rule belongs to the cart.
- Views carry ids only. The client renders products from its own store, and the contract suite rejects per-line product payloads.
- Analytics events fire only on real state changes: a new add, a removal, or a successful move.
- Comments in the file say `module.ts` wires the `personalData.erase` hook and the product-deletion subscription that call `removeByUserId` and `removeByProductId`.
