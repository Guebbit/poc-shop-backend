---
source: src/modules/cart/controllers/delete-cart-item.ts
source_sha256: 7590dc5ca7b5002861523c767944f5fa92c3909d21dcc62e1cddded58f7d0cf0
context_sha256: d4ddd006ddf877c1e8aaa621699678461a7b1244f89ab068a3ac075a5e840057
generated_at: 2026-12-14T12:17:53.722288+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/controllers/delete-cart-item.ts

## Purpose
Controller for `DELETE /cart/items/:productId`. It is a thin HTTP adapter. It validates the path parameter, calls `cartService.removeItemById`, and returns the updated cart.

## Key elements
- `deleteCartItem(request, response)`: the exported Express handler.
  - Reads the user id from `request.authContext!.id`. It assumes auth middleware has already run.
  - Validates `productId` with `requireId`, using the path segment as the only source. If validation fails, `requireId` handles the response and the handler returns early.
  - Calls `cartService.removeItemById(userId, productId, callerContextOf(request))`.
  - If `refused(response, result)` reports a refusal, the handler stops. Otherwise it sends `successResponse<CartResponse>` with `result.data` and status 200.
  - Rejections go to `catchAs(response, 'deleteCartItem')`.

## Relationships
- `src/infrastructure/http/ids.ts`: provides `requireId`. It is configured with `notFound`, `name: 'productId'` and `surface: 'path'`.
- `src/infrastructure/http/request.ts`: provides `callerContextOf`, which builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: provides `successResponse`, which sends the 200 payload.
- `src/infrastructure/http/controller.ts`: provides `refused`, which handles service refusals, and `catchAs`, which handles errors.
- `src/modules/cart/services/index.ts`: exports `cartService`, which does the removal.
- `src/types/index.ts`: supplies the `CartResponse` type.
- `src/modules/cart/routes.ts`: the route table that registers this handler for the DELETE path.

## Notes
- A malformed `productId` returns the same 404 copy (`cart.item-not-found`) as an item that is not in the cart. The service also returns 404 when the item is absent.
- The handler returns a promise on the service path. It returns `undefined` when ID validation fails or the service refuses.
