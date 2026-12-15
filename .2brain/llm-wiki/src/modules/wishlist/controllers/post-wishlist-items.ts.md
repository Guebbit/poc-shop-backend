---
source: src/modules/wishlist/controllers/post-wishlist-items.ts
source_sha256: 838246bc7ebe8cedb83db41fdd9aa8d3ad7c16b77b83646f7a87995116ab727d
context_sha256: 842e6f0e57659e66a4e8c532a062927f3705de1e55528174c924b8cad8305f7e
generated_at: 2026-12-14T15:03:40.652322+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/controllers/post-wishlist-items.ts

## Purpose
HTTP controller for `POST /wishlist/items`. It is a thin adapter that validates the request body, calls the wishlist service's `add` for the authenticated user, and returns the whole updated wishlist with a 200 status.

## Key elements
- `postWishlistItems(request, response)`: the exported Express handler.
  - Reads `userId` from `request.authContext!.id`. The non-null assertion assumes auth middleware has already run.
  - Validates `request.body` against `CreateWishlistItemBody` with `parseBody`. If the body is invalid, `parseBody` has already responded (the doc comment says a `productId` that isn't this backend's id gets a 422) and the handler returns.
  - Calls `wishlistService.add(userId, body.productId, callerContextOf(request))`.
  - If `refused(response, result)` is true, the handler stops. Otherwise it sends `successResponse<WishlistResponse>(response, result.data, 200)`.
  - Any rejected promise goes to `catchAs(response, 'createWishlistItem')`.

## Relationships
- `src/infrastructure/http/controller.ts`: provides `parseBody` (body validation), `refused` (turns a refused service result into a response), and `catchAs` (error handler labelled `'createWishlistItem'`).
- `src/infrastructure/http/request.ts`: provides `callerContextOf(request)`, which builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: provides `successResponse`, used to send the 200 payload.
- `src/modules/wishlist/service.ts`: exports `wishlistService`, whose `add` method holds the business logic. This controller only forwards to it.
- `src/types/index.ts`: supplies the `CreateWishlistItemRequest` and `WishlistResponse` types (imported as `@types`).
- `src/modules/wishlist/routes.ts`: the route table that registers this handler for `POST /wishlist/items`. The registration is not visible in this file.

## Notes
- The `CreateWishlistItemBody` schema is imported from `@api/schemas.zod` and is used by `parseBody` to validate the body.
- The response is 200 with the full wishlist, not 201. No `Location` header is set, because a saved item is treated as a line of the wishlist and not as its own resource.
- Saving an already-saved product returns the same 200 and nothing is fired twice. The doc comment gives a double-clicked heart icon as the reason.
- The handler is not `async`. It returns `undefined` on early exits and the promise chain otherwise.
