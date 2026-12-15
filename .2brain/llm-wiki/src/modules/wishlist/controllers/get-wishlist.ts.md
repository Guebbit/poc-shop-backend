---
source: src/modules/wishlist/controllers/get-wishlist.ts
source_sha256: 5769f4c25c89ca9f69f727965a82505c161370283734b2b3d0b97ba65a6d59f7
context_sha256: f0bf0fe9be84540b2cdbbd2c8c603672ae8982cbb6e6f034bcd9dc81dcdacb15
generated_at: 2026-12-14T15:03:19.917408+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/controllers/get-wishlist.ts

## Purpose
Controller for `GET /wishlist`. It is a thin HTTP adapter that returns the authenticated user's saved products by delegating to the wishlist service. It returns product ids only, like the cart, so the client joins them against its own product store.

## Key elements
- `getWishlist(request, response)`: Express handler. It reads the user id from `request.authContext!.id` and calls `wishlistService.get`. On success it sends the resulting view with `successResponse<WishlistResponse>`. On failure it passes the error to `catchAs(response, 'getWishlist')`.

## Relationships
- `src/modules/wishlist/service.ts`: exports `wishlistService`, whose `get(userId)` method produces the wishlist view.
- `src/infrastructure/http/response.ts`: supplies `successResponse`, which writes the success payload.
- `src/infrastructure/http/controller.ts`: supplies `catchAs`, which handles errors and tags them with the handler name `'getWishlist'`.
- `src/types/index.ts` (imported as `@types`): supplies the `WishlistResponse` type for the response payload.
- `src/modules/wishlist/routes.ts`: the route module that wires this handler to `GET /wishlist`.

## Notes
- The handler uses a non-null assertion on `request.authContext!`. It assumes authentication middleware has already populated the context, and it does no check of its own.
- It returns the promise chain rather than using `async`/`await`.
