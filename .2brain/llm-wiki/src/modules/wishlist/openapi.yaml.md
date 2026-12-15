---
source: src/modules/wishlist/openapi.yaml
source_sha256: 97e2ff98ca469b2cddde317af3036858245fc0b186ee72f8227df20131d8de44
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T15:04:31.857867+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0) for the wishlist module. It describes the endpoints through which an authenticated user saves, lists, removes, and moves products into the cart. It also declares the module's error codes and its section of the account data export, so the module can be bundled in or removed as a unit.

## Key elements
- **Tag `Wishlist`** (`x-family: Catalogue`): groups all operations; "products a user saved for later".
- **`x-error-codes`**: `WISHLIST_LIMIT_REACHED` (409), raised when a *new* product is saved and the list already holds `NODE_WISHLIST_MAX` products (default 250). Re-saving a product already on the list is never refused.
- **`x-personal-data`**: adds a `wishlist` array of `WishlistExportItem` to the `POST /account/export` response (`AccountExportResponse`).
- **`GET /wishlist`** (`getWishlist`): returns the user's saved product ids. Never paginated and never 404; an empty list is a normal 200.
- **`POST /wishlist/items`** (`createWishlistItem`): saves `productId` from the body.
  - It answers 200 with the whole wishlist, with no `Location` header.
  - Saving an already-saved product is an idempotent 200.
  - The product must be publicly visible, otherwise 404.
  - Products with `purchasable: false` can still be saved.
  - Other errors: 409 (limit reached), 422 (missing or malformed `productId`), 401.
- **`DELETE /wishlist/items/{productId}`** (`deleteWishlistItem`): removes a line and returns the updated wishlist. A line the caller doesn't hold is a 404, to signal a stale client view.
- **`POST /wishlist/items/{productId}/move-to-cart`** (`moveWishlistItemToCart`):
  - Adds one unit to the cart (incrementing if the product is already there) and removes the wishlist line.
  - The cart is written first, so a partial failure leaves the product saved rather than lost.
  - Stock clamps as in `POST /cart/items`. If nothing could be added, the line stays saved and `warnings` explains why.
  - Any signed-in account, staff included, may use it.
  - Declared errors: 409 `CART_LINE_LIMIT_REACHED`, 422 `CART_QUANTITY_LIMIT`. Responses also list 401, 403, 404 and 422.
  - It returns only the wishlist; the client reads the cart separately.
- **Schemas**:
  - `CreateWishlistItemRequest`: `{productId}`.
  - `WishlistItem`: `{productId}` only, with no quantity by design.
  - `WishlistExportItem`: the stored line alone, with no live availability.
  - `WishlistResponse`: `{items: WishlistItem[], warnings?}`.
  - All are `additionalProperties: false`.

## Relationships
The dependency graph lists no neighbors for this file. It has no tracked dependencies on, or dependents among, other files.

## Notes
- Every operation requires `bearerAuth`.
- Wishlist lines hold ids only. Clients render products from their own store and fetch availability in one batch.
- The 404 on move-to-cart can mean either "not on the wishlist" or "no longer publicly visible". The second case is the cart's decision, because a saved line can outlive its catalogue visibility.
- `403` is listed on move-to-cart even though the comments say no role is refused.
