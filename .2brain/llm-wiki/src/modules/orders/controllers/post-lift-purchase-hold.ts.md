---
source: src/modules/orders/controllers/post-lift-purchase-hold.ts
source_sha256: dd8f76137a9e37b0e6b09c512dd6d54e4257cef85335cfcbe82e15b8999cc1f5
context_sha256: 6f75c368f29c4b0d8a11fffbda4874fff9d1df32420bb16ee594d46df288a23d
generated_at: 2026-12-14T13:19:12.990516+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/controllers/post-lift-purchase-hold.ts

## Purpose
Express controller for `POST /purchase-holds/:userId/lift`. It ends the purchase hold (a pause staff put on one account) immediately and restarts the cancellation count. The controller only handles HTTP concerns. The business rules live in the order service.

## Key elements
- `postLiftPurchaseHold`: the exported handler, wrapped with `namedHandler('liftPurchaseHold', ...)`.
  - It reads `userId` with `requireId`, using the param name `userId` and the not-found key `users.not-found`. If the ID is missing or invalid, it returns early with an already-resolved promise.
  - It calls `orderService.liftPurchaseHold(userId, callerContextOf(request))`.
  - If `refused(response, result)` is true, it stops, because the refusal response has already been sent.
  - Otherwise it sends `successResponse(response, result.data, 200)`.
  - Rejections go to `catchAs(response, 'liftPurchaseHold')`.

## Relationships
- `src/infrastructure/http/controller.ts`: supplies `namedHandler` (names and wraps the handler), `refused` (sends the service's refusal response), and `catchAs` (error handler).
- `src/infrastructure/http/ids.ts`: `requireId` validates and extracts the `userId` route param.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: `successResponse` formats the 200 response.
- `src/modules/orders/services/index.ts`: provides `orderService`, whose `liftPurchaseHold` does the actual work.
- `src/modules/orders/purchase-hold-routes.ts`: the route module that mounts this handler. The mounting itself isn't visible in this file.

## Notes
- Per the source comments, `orderService.liftPurchaseHold` owns the 404, the 403 for a staff account, and the audit row. The controller does not implement these checks.
- Further background is in `docs/modules/orders.md#the-purchase-hold`.
