---
source: src/modules/wishlist/openapi.yaml
source_sha256: 97e2ff98ca469b2cddde317af3036858245fc0b186ee72f8227df20131d8de44
context_sha256: 25e2ff2577a15ee26b8406d80502e81416dc5f2dee4bae84cda8cb2bb8fce3b3
generated_at: 2026-12-19T12:28:33.045213+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the wishlist module. It describes the endpoints for a user's saved products, the module's error code, and the module's section of the account data export. Shared responses, parameters and the `Id` schema are referenced from the root contract rather than redefined here.

## Key elements
- **Tag `Wishlist`** (`x-family: Catalogue`): the tag all of this module's operations use.
- **`x-error-codes`**: declares `WISHLIST_LIMIT_REACHED` (409). It is raised when the list already holds `NODE_WISHLIST_MAX` products (250 by default) and a new product is saved. Saving a product that is already on the list is never refused.
- **`x-personal-data.wishlist`**: an array of `WishlistExportItem`. The bundler adds it to `AccountExportResponse` for `POST /account/export`. Removing the module removes the section.
- **`GET /wishlist`** (`getWishlist`): returns the saved product ids as a `WishlistResponse`. It is never paginated and never returns 404, because an empty wishlist and a missing one are the same state.
- **`POST /wishlist/items`** (`createWishlistItem`): saves the `productId` from the body. It returns 200 with the whole wishlist and no `Location`. The call is idempotent. The product must be publicly visible, otherwise it returns 404. Products with `purchasable: false` can still be saved. Other responses are 401, 409 (list full) and 422.
- **`DELETE /wishlist/items/{productId}`** (`deleteWishlistItem`): removes a line. It returns 404 if the caller doesn't hold that line. It returns the updated wishlist.
- **`POST /wishlist/items/{productId}/move-to-cart`** (`moveWishlistItemToCart`): turns the saved line into one cart line, or increments an existing one, and removes it from the wishlist. It returns the updated wishlist. Stock is clamped as in `POST /cart/items`. Responses are 401, 403, 404, 409 and 422. Its operation-level `x-error-codes` list `CART_LINE_LIMIT_REACHED` (409) and `CART_QUANTITY_LIMIT` (422).
- **Schemas**:
  - `CreateWishlistItemRequest`: only `productId`.
  - `WishlistItem`: only `productId`. It deliberately has no quantity.
  - `WishlistExportItem`: only `productId`. It is the stored line alone, without availability.
  - `WishlistResponse`: `items` plus optional `warnings`, which references `CartWarnings` from the cart module's contract.

All operations use `bearerAuth`.

## Relationships
- **`shared/contracts/openapi.root.yaml`**: supplies the `Unauthorized`, `NotFound`, `Conflict`, `Forbidden` and `ValidationError` responses. It also supplies the `ProductIdPathParam` parameter and the `Id` schema, all through relative `$ref`s.
- **`src/modules/wishlist/module.ts`**: the module implementation that this contract describes.
- **`src/modules/tasks/openapi.yaml`**: a sibling module contract. This file doesn't reference it directly.

## Notes
- `move-to-cart` writes the cart first and removes the wishlist line second. A failure part-way leaves the product saved rather than lost.
- If nothing could be added (sold out, not on sale, or the line already holds all that can be bought), the line stays saved and `warnings` explains why.
- A `move-to-cart` 404 can mean the product is not on the wishlist or is no longer publicly visible. The visibility check is the cart's decision, because saved lines outlive catalogue visibility.
- Any signed-in account can move an item, staff included. The 403 response is declared anyway.
- `GET /wishlist` returns ids only. Clients render products from their own store and fetch availability in one batch with `GET /products/availability`.
