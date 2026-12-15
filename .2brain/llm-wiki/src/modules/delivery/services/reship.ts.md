---
source: src/modules/delivery/services/reship.ts
generated_at: 2026-12-14T12:33:48.226208+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/reship.ts

## Purpose
Implements sending delivered goods again as a replacement under the legal guarantee. It reopens the returned units on the same fulfillment orders they originally shipped from. It creates no new order, invoice or revenue. It tops up the stock hold and puts any part the shelf can't cover on an owed fulfillment order that starts on hold. It then moves the order back to `processing`, so the replacement ships through the normal shipping flow. It runs inside the caller's transaction (a return's receipt).

## Key elements
- `reopenForReplacement(orderId, lines, session, actor)` is the only export. It does the following:
  1. Reads the order through `orderService.readOrder`.
  2. Loads the order's fulfillment orders.
  3. Calls `planReopening` to decide which units reopen on which fulfillment order.
  4. Calls `orderService.topUpStock` and treats any positive `owed` quantity as the part the shelf can't cover.
  5. Reopens the lines with `reopenLines`.
  6. If anything is owed, creates an owed fulfillment order through `createOwedFulfillmentOrder`, with a promise from `promiseFor`.
  7. Calls `reportProgress`.
  8. Calls `orderService.reopenForFulfillment(orderId, session, actor)` to step the order back to `processing`.
- `reopenLines` (internal) handles each planned reopening:
  - It finds the origin fulfillment order.
  - It rebuilds the lines with `withLoss`, handing the owed units to the owed order via `shareOwed`.
  - It recomputes the status with `statusOfLines`, keeping `on_hold` if the origin was on hold.
  - It saves the change with `fulfillmentOrderRepository.claim`, using the origin's `revision` as an optimistic-concurrency check.

## Relationships
- **`domain/reship.ts`, `domain/lost.ts`, `domain/fulfillment.ts`, `domain/index.ts`**: supply the pure logic imported through the domain barrel: `planReopening`, `shareOwed`, `statusOfLines`, `withLoss`, and the `ProductQuantity` and `Reopening` types.
- **`repository.ts` / `model.ts`**: `fulfillmentOrderRepository` provides `findByOrderId` and `claim`. `FulfillmentOrderDocument` is the document type.
- **`act.ts`**: provides `refuse`, which raises the `ActRefusal` errors.
- **`progress.ts`**: `reportProgress` is called after the units are reopened.
- **`owed.ts`**: provides `createOwedFulfillmentOrder` and `promiseFor` for the owed part.
- **Orders module** (`src/modules/orders/index.ts`): `orderService` provides `readOrder`, `topUpStock` and `reopenForFulfillment`.
- **`src/types/index.ts`**: provides the `FulfillmentOrderKind` and `FulfillmentOrderStatus` enums.

## Notes
- It is all or nothing. Every refusal is a 409 `DELIVERY_NOT_REOPENABLE` that aborts the caller's transaction. This happens when:
  - the order is missing,
  - `planReopening` returns nothing (fewer units shipped than come back),
  - a `claim` fails, which means a concurrent change to the fulfillment order,
  - the order can't step back to `processing`.
- The availability entry is not refreshed here. The caller must do that.
- Only `delivered` or `shipped` orders can be reopened; any other state is refused.
- The owed order's line titles are looked up from the existing fulfillment orders' lines.
