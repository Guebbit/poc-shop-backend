---
source: src/modules/delivery/services/reship.ts
generated_at: 2026-12-15T06:13:46.370576+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/reship.ts

## Purpose
Implements sending delivered goods again as a replacement under the legal guarantee, after a return. Returned units are reopened on the same fulfillment orders they originally shipped from (no new order, invoice or revenue). The stock hold is topped up, any part the shelf can't cover goes onto an owed fulfillment order on hold, and the order goes back to `processing` so the replacement ships through the normal shipping flow. It runs inside the caller's transaction (a return's receipt).

## Key elements
- **`reopenForReplacement(orderId, lines, session, actor)`** (exported): the entry point. It works in these steps:
  1. Reads the order through the orders service.
  2. Loads the order's fulfillment orders.
  3. Calls `planReopening` to decide which units reopen on which fulfillment order.
  4. Tops up stock with `orderService.topUpStock`. Lines with `owed > 0` become the owed set.
  5. Calls `reopenLines`.
  6. If anything is owed, creates an owed fulfillment order with `createOwedFulfillmentOrder` and a `promiseFor` promise.
  7. Calls `reportProgress`.
  8. Calls `orderService.reopenForFulfillment` to move the order back to `processing`.
- **`reopenLines`** (internal): for each reopening, finds the origin fulfillment order and builds new lines with `withLoss`. It then writes them with an optimistic `fulfillmentOrderRepository.claim` (checked against `revision`), setting status from `statusOfLines`. The status is computed with the "on hold" flag taken from the origin's current status. Units owed go to the owed order via `shareOwed`'s per-order split, so a line never holds more than the shelf can send.

## Relationships
- **`../domain`** (`fulfillment.ts`, `lost.ts`, `reship.ts`, via `index.ts`): supplies the pure planning helpers `planReopening`, `shareOwed`, `statusOfLines`, `withLoss`, and the `ProductQuantity` and `Reopening` types.
- **`../repository`** and **`../model`**: `fulfillmentOrderRepository` (`findByOrderId`, `claim`) and the `FulfillmentOrderDocument` type.
- **`./act`**: provides `refuse`, which throws the `ActRefusal` errors.
- **`./progress`**: `reportProgress` is called after units reopen.
- **`./owed`**: `createOwedFulfillmentOrder` and `promiseFor` create the owed order for the uncovered part.
- **`@modules/orders`** (`src/modules/orders/index.ts`, `services/index.ts`): `orderService` handles the stock hold (`topUpStock`) and the order status change (`reopenForFulfillment`).
- **`@types`** (`src/types/index.ts`): `FulfillmentOrderKind` and `FulfillmentOrderStatus` enums.

## Notes
- All-or-nothing: every refusal is a 409 `DELIVERY_NOT_REOPENABLE` (`delivery.not-reopenable`), and it aborts the caller's transaction. Refusals happen when:
  - the order is missing;
  - `planReopening` returns nothing (fewer units shipped than come back);
  - a `claim` loses a revision race;
  - the order can't be reopened for fulfillment.
- The caller must refresh the availability entry itself. The `session` doc says this is the caller's responsibility.
- `reopenLines` silently skips a reopening whose origin fulfillment order isn't found in the list.
- The owed order's `orderId` falls back to the order's `_id` when no fulfillment orders exist. Titles for its lines are taken from the existing fulfillment order lines, or `''` if none match.
- The file's doc comment links to `docs/modules/delivery.md#replacement-after-a-return`.
