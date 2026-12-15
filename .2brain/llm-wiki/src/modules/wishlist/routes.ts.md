---
source: src/modules/wishlist/routes.ts
source_sha256: 4faf22bdce205013829fafebb8793c2fa0ad19af80f807098579a24b58efb0d9
context_sha256: 81a712067fd01ed8a6b03478bcfdd0718966fe0b0ab78dd7e0c475751af26eff
generated_at: 2026-12-14T15:05:12.677320+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/routes.ts

## Purpose
Defines the Express route table for the wishlist module. Every route is authenticated and none is admin-only, because a wishlist belongs to the signed-in user. A saved product is a line of the wishlist, written through the `/items` sub-path.

## Key elements
- `router` (exported `Router`): the wishlist router.
- `router.use(getAuth, isAuth)`: applies authentication to every route in the router.
- `GET /` → `getWishlist`: returns the wishlist.
- `POST /items` → `postWishlistItems`: saves a product. Saving an already-saved product is a no-op.
- `POST /items/:productId/move-to-cart` → `postMoveToCart`: moves a saved product to the caller's basket. It needs no rule beyond being signed in.
- `DELETE /items/:productId` → `deleteWishlistItem`: removes one saved product.

## Relationships
- `src/kernel/middlewares/authorizations.ts`: supplies `getAuth` and `isAuth`, which guard the whole router.
- `src/modules/wishlist/controllers/get-wishlist.ts`, `post-wishlist-items.ts`, `post-move-to-cart.ts` and `delete-wishlist-item.ts`: provide the handlers for the four routes.
- `src/modules/wishlist/module.ts`: a graph neighbor of this file. The file itself does not show how the router is mounted. The `/wishlist` prefix in the route comments suggests it is mounted under that path.
- `src/modules/wishlist/tests/unit/routes.test.ts`: unit tests for this route table.

## Notes
- The auth middleware is registered with `router.use` before any route, so the order matters. Any route added below it is authenticated automatically.
- Writes go through the `/items` sub-resource, not the wishlist root. The module docs point to `docs/understand/write-methods.md#a-line-is-written-through-its-parent`.
