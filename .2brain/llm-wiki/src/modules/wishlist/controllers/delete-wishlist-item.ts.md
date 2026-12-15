---
source: src/modules/wishlist/controllers/delete-wishlist-item.ts
source_sha256: 5f7259adae6f61c6dbb0d88b95995439d46ba6a87337f92d8cf75aabfcd4611e
context_sha256: 842e23a7f8fb1ffecf891b7169ae19c78511a7a75a58829a3b83caad740249e2
generated_at: 2026-12-14T15:03:12.388570+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/controllers/delete-wishlist-item.ts

## Purpose
Controller for `DELETE /wishlist/items/:productId`. It is a thin HTTP adapter over the wishlist service's `remove` call: it validates the product id, calls the service, and sends back the updated wishlist.

## Key elements
- `deleteWishlistItem(request, response)`: the exported Express handler.
  - Reads the user id from `request.authContext!.id`.
  - Validates `productId` with `requireId`, using the not-found key `wishlist.not-found` and the name `productId`. If validation fails it returns early, because `requireId` has already handled the response.
  - Calls `wishlistService.remove(userId, productId, callerContextOf(request))`.
  - If `refused(response, result)` reports the result was refused, the handler stops there.
  - Otherwise it sends `successResponse<WishlistResponse>(response, result.data, 200)`.
  - Rejections are handled by `.catch(catchAs(response, 'deleteWishlistItem'))`.

## Relationships
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/ids.ts`: `requireId` validates the `productId` route param.
- `src/infrastructure/http/response.ts`: `successResponse` writes the 200 response.
- `src/infrastructure/http/controller.ts`: `refused` handles refused service results. `catchAs` handles thrown errors.
- `src/modules/wishlist/service.ts`: provides `wishlistService`, whose `remove` method does the actual removal.
- `src/types/index.ts`: supplies the `WishlistResponse` type for the success payload.
- `src/modules/wishlist/routes.ts` is a graph neighbor and presumably registers this handler, but the route wiring is not visible in this file.

## Notes
- The handler assumes auth middleware has already set `request.authContext`. The non-null assertion `!` means it does not check this itself.
- Per the doc comment, a line the caller cannot see returns 404. This is deliberate, so a caller with a stale view learns about it. It is the same contract the cart's remove keeps. The 404 itself comes from the id validation and service result handling, not from code in this file.
- The handler returns `undefined` on early exits and a promise otherwise.
