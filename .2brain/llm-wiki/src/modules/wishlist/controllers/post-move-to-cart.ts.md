---
source: src/modules/wishlist/controllers/post-move-to-cart.ts
source_sha256: 9725dd81738f4d7b55c4f6405f0444bedffbbab9582d7ca6cc419919dadaf60f
context_sha256: 842e23a7f8fb1ffecf891b7169ae19c78511a7a75a58829a3b83caad740249e2
generated_at: 2026-12-14T15:03:29.577238+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/controllers/post-move-to-cart.ts

## Purpose
Express controller for `POST /wishlist/items/:productId/move-to-cart`. It is a thin HTTP adapter over the wishlist service's `moveToCart`. The operation turns one saved wishlist product into one cart line (quantity 1, incremented if the cart already holds it) and removes it from the wishlist.

## Key elements
- `postMoveToCart(request, response)`: the only export. It does the following:
  1. Reads the user id from `request.authContext!.id`.
  2. Validates `:productId` with `requireId`. If the id is invalid, it responds with the `wishlist.not-found` error key (`name: 'productId'`) and returns early.
  3. Calls `wishlistService.moveToCart(userId, productId, callerContextOf(request))`.
  4. If `refused(response, result)` is true, it stops, since the refusal response has already been handled.
  5. Otherwise it sends `successResponse<WishlistResponse>(response, result.data, 200)`.
  6. Any rejection goes to `catchAs(response, 'postMoveToCart')`.

## Relationships
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/ids.ts`: `requireId` validates the `productId` route param.
- `src/infrastructure/http/response.ts`: `successResponse` formats the 200 reply.
- `src/infrastructure/http/controller.ts`: `refused` handles service refusals, and `catchAs` handles thrown errors.
- `src/modules/wishlist/service.ts`: provides `wishlistService`, whose `moveToCart` holds the business logic.
- `src/types/index.ts`: `WishlistResponse` is the response payload type.
- `src/modules/wishlist/routes.ts`: this is the neighbor that wires the handler to the route. The controller file itself does not reference it.

## Notes
- The user id comes from `request.authContext!` with a non-null assertion. This assumes auth middleware has already run on the route.
- Per the doc comment, the order is cart write first, wishlist removal second. The service explains why a shopper can always repair that order. The controller does not implement the ordering.
