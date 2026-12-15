---
source: src/modules/orders/services/index.ts
source_sha256: 2c157f60f4e47b819624df9ba66c37ea1432897d8da66c91aeac8ec552a8828b
context_sha256: 4fad75f87294b56949cd24efd093f58ebb4f9ebb65e824b502b89a11cc81ef08
generated_at: 2026-12-14T13:25:39.218452+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/index.ts

## Purpose
Barrel for the Order service. It collects the per-flow service functions (one file per flow) into a single `orderService` object. Controllers and cross-module callers use that object as the only way into Order business logic. It also re-exports a few types and config getters.

## Key elements
- **`orderService`**: the public surface, a flat object of functions imported from sibling files. They fall into these groups:
  - **Reads and scoping**: `search`, `getById`, `getForCaller`, `findManyByIds`, `findOwnOrders`, `ownOrderIds`, `ownLiveOrderIds`, `openUnpaidOrderIds`, `orderBriefsByIds`, `billingAddressOf`, `shippingAddressOf`, `ordersDigest`, `shippingMethodsOf`. Scope helpers: `callerScope`, `cancelScope`, `actorOf`, `ownerScope`, `ownLiveScope`.
  - **Create, update, remove**: `create`, `recordCreated`, `updateById`, `removeById`, `restoreById`, and `placeOrder`, which the file header calls the one function that writes a new order.
  - **Cancel and withdraw**: `cancelOnRequestById`, `withdrawById`, `withdrawWithin`, `expireReservationById`, `cancelForPaymentMismatchById`.
  - **Status and fulfillment**: `markProcessing`, `settleFulfillment`, `reopenForFulfillment`, `markPaymentStatus`, `markReturnStatus`, `markMoneyReceived`, `overrideStatus`, `extendGuarantee`. Stock and fulfillment helpers: `readOrder`, `recordFulfillmentProgress`, `shipStock`, `topUpStock`, `releaseStock`, `releaseTopUp`, `extendHold`, `isPayableNow`, `refreshShelf`.
  - **Notifications**: `mailOrderPlaced`, `mailOrderCanceled`, `mailBuyer`, `mailBuyerOfOrder`.
  - **Purchase holds**: `considerPurchaseHold`, `purchaseHoldOf`, `listPurchaseHolds`, `setPurchaseHold`, `liftPurchaseHold`, `heldAccountView`, `collectPurchaseHold`, `erasePurchaseHold`, `reapExpiredPurchaseHolds`.
  - **Address corrections and export**: `correctShippingAddress`, `correctBillingAddress`, `openOrderExport`.
  - **Timeline and notes**: `appendTimeline`, `addNote`, `deleteNote`, `readTimeline`, `collectTimelineOf`, `clearTimelineActor`, `scrubTimelineText`.
  - **Statistics**: `paidBuckets`, `productTotals`, `categoryTotals`, `productSeries`, `customerCounts`, `cancellationCohort`, `pipeline`.
  - **Retention and PII**: `detachUserId`, `eraseUserOrders`, `startOrderPiiClock`, `anonymizeDueOrders`, `reencryptOrders`, `freezeOrderLines`.
  - **Action decoration**: `withActions`, `withListActions`.
- **Type re-exports**: `OrderBrief`, `PlaceOrderInput`, `PlaceOrderLine`, `PlaceOrderOutcome`, `PlaceOrderShipping`, `CancelCause`, `OrderExport`, and the stats types (`PaidBucket`, `ProductTotal`, `CategoryTotal`, `ProductSeriesRead`, `AwaitingTransfers`, `PipelineRead`).
- **Config re-exports**: `orderFrontendLink`, `orderPagePath`, `withdrawalPeriodDays`, taken from `../config`.

## Relationships
The file shows only its own imports, not who imports it. Its neighbors are modules that appear to consume `orderService`:
- **Cart**: `post-checkout.ts` (controller), `checkout.ts` and `reorder.ts` (services), and the integration tests `service.test.ts` and `stock.test.ts`.
- **Delivery**: `module.ts` and the services `act.ts`, `announce.ts`, `board.ts`, `cancel-remainder.ts`, `cut.ts`, `deliver.ts`, `digest.ts` and `ensure.ts`.
- **`scenarios/flows/shop-history.ts`**.

## Notes
- This file contains no logic. New order behavior goes in a flow file under `services/`, and then gets registered in `orderService`.
- The config getters are re-exported here, not from the module's own top-level barrel. A module's public barrel may only publish services, domain, events, emails and model (lint rule `local/barrel-allowed-sources`).
- `place.ts` is the single write path for new orders. `scope.ts` decides who may see what, and every read goes through it.
