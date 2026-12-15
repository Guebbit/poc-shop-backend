---
source: src/modules/orders/controllers/post-place-purchase-hold.ts
source_sha256: 5cc2d6d065d07768ee5db6010fa90117b46c485726ed7982595c5e4b40d75ab4
context_sha256: 6f75c368f29c4b0d8a11fffbda4874fff9d1df32420bb16ee594d46df288a23d
generated_at: 2026-12-14T13:19:19.720505+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/controllers/post-place-purchase-hold.ts

## Purpose
Express controller for `POST /purchase-holds/:userId/place`, which lets staff pause checkout for a single account. It validates the request, delegates to the order service, and returns the result as an HTTP response. Further background is in `docs/modules/orders.md#the-purchase-hold`.

## Key elements
- **`postPlacePurchaseHold`**: the only export. It is an Express handler wrapped in `namedHandler('placePurchaseHold', ...)`. It does the following, in order:
  1. Reads `userId` from the request with `requireId`. If the id is invalid, the failure is reported as `users.not-found`.
  2. Validates `request.body` against `PlacePurchaseHoldBody` (from `@api/schemas.zod`) using `parseBody`.
  3. Calls `orderService.setPurchaseHold(userId, { until: new Date(body.until), note: body.note }, callerContextOf(request))`.
  4. If the service result is a refusal, `refused(response, result)` handles it. Otherwise the handler sends `successResponse(response, result.data, 200)`.
  5. Rejections are passed to `catchAs(response, 'placePurchaseHold')`.

## Relationships
- `src/infrastructure/http/controller.ts` provides `namedHandler`, `parseBody`, `refused` and `catchAs`.
- `src/infrastructure/http/ids.ts` provides `requireId`.
- `src/infrastructure/http/request.ts` provides `callerContextOf`, which builds the caller context passed to the service.
- `src/infrastructure/http/response.ts` provides `successResponse`.
- `src/modules/orders/services/index.ts` provides `orderService`, whose `setPurchaseHold` holds the business logic.
- `src/modules/orders/purchase-hold-routes.ts` is the neighbor file for routing. This file does not import it, so the route is presumably registered there.

## Notes
- The controller holds no business rules. According to its doc comment, `orderService.setPurchaseHold` owns the 404, the 403 for a staff account, and the audit row. The handler only relays refusals.
- The handler replaces the account's hold with a manual one ending at `until`.
- Each validation step returns `Promise.resolve()` early when `requireId` or `parseBody` has already written the error response.
- `body.until` is converted with `new Date(...)`, so any further validation of that value depends on the `PlacePurchaseHoldBody` schema.
