---
source: src/modules/delivery/services/reship.ts
source_sha256: ae4e8f483a2734ba8f663d61f8ad5871965b7397f21ac87dc132628b8c588d0a
context_sha256: ae50489d21d6d3f61fdd99e36a8942e97b39679064d5e903b0e2fb03ebd5c693
generated_at: 2026-12-19T11:29:35.223806+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/reship.ts

## Purpose
Implements sending delivered goods again as a replacement under the legal guarantee. Returned units are reopened on the same fulfillment orders they originally shipped from. No new order, invoice or revenue is created. The stock hold is topped up, any part the shelf cannot cover goes on an "owed" fulfillment order on hold, and the order returns to `processing` so the replacement ships through the normal shipping flow. It runs inside the caller's transaction, which is a return's receipt.

## Key elements
- `reopenForReplacement(orderId, lines, session, actor)` is the only export. Its steps are:
  1. Read the order with `orderService.readOrder`.
  2. Load its fulfillment orders and plan the reopening with `planReopening`.
  3. Top up stock with `orderService.topUpStock`, and treat any `owed > 0` as the shortfall.
  4. Reopen the lines.
  5. If there is a shortfall, create an owed fulfillment order.
  6. Call `reportProgress`.
  7. Call `orderService.reopenForFulfillment`, which moves the order back to `processing`.
- `reopenLines` (internal) handles each planned reopening. It finds the origin fulfillment order, applies `withLoss` to its lines with that order's share of the owed units, and recomputes status with `statusOfLines`. It saves through `fulfillmentOrderRepository.claim`, which is guarded by the order's `revision`. If the claim fails it refuses.

## Relationships
- **`../domain`** supplies the pure planning helpers `planReopening`, `shareOwed`, `statusOfLines` and `withLoss`, plus the `ProductQuantity` and `Reopening` types.
- **`../repository`**: `fulfillmentOrderRepository` does the reads and the optimistic writes (including `.claim`).
- **`../model`** provides the `FulfillmentOrderDocument` type.
- **`./act`** provides `refuse`, which raises the 409 refusal.
- **`./progress`** provides `reportProgress`, called after the units are reopened.
- **`./owed`** provides `createOwedFulfillmentOrder` and `promiseFor` for the shortfall order.
- **`@modules/orders`**: `orderService` supplies `readOrder`, `topUpStock` and `reopenForFulfillment`.
- **`@types`** provides the `FulfillmentOrderKind` and `FulfillmentOrderStatus` enums.

## Notes
- It is all or nothing. Every refusal is `409 DELIVERY_NOT_REOPENABLE` (`delivery.not-reopenable`) and aborts the caller's transaction. A refusal happens when:
  - the order is missing;
  - `planReopening` returns nothing, for example because fewer units shipped than come back;
  - a `claim` fails;
  - `reopenForFulfillment` returns falsy, meaning the order is not in a state a replacement can leave from.
- Only `delivered` or `shipped` orders step back to `processing`, according to an inline comment.
- The caller must refresh the availability entry, because this function does not.
- Fulfillment orders passed to `planReopening` are tagged `physical` when `kind === FulfillmentOrderKind.physical`.
- The owed order's line titles are taken from the existing fulfillment order lines.
- The owed fulfillment order is created with `promiseFor(owed, new Date())`.
- The owed units are shared out across the reopened fulfillment orders. This keeps a line from holding more than the shelf can send.
