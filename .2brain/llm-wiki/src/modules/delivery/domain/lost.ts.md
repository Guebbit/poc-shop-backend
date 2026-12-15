---
source: src/modules/delivery/domain/lost.ts
source_sha256: 122a6862d22de938a6b8c852bbb13aa2a59aa7a678dd92ec98958ff5221be1fe
context_sha256: 9c3ac6a62ee9e78e32d2bdae12aa117a806df3ff27895f9791f6dda99ffa542b
generated_at: 2026-12-14T12:29:39.284003+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/domain/lost.ts

## Purpose
Pure domain logic for a parcel that will not arrive and for the same parcel turning up later. It decides when a shipment may be reported lost, how a fulfillment order's lines change on loss and on restoration, when restoration is allowed, and what date the owed units are promised for. Lost units reopen on the same fulfillment order and ship again normally. The part the shelf cannot cover moves to a new fulfillment order on hold. There are no database calls, so every case is unit-testable.

## Key elements
- `losable(shipment, arrivalOpen)`: returns true when the order can still record an arrival, the shipment lifecycle allows `'lose'` from its status, and the kind is `FulfillmentOrderKind.physical`.
- `LosableShipment`, `LostShipmentFacts`, `RestorableFulfillmentOrder`: minimal input shapes for the functions below.
- `Restoration`: the result of planning a restoration. It holds `shipped` (every unit the shipment carried), `owed` (units that had moved to owed fulfillment orders) and `owedFulfillmentOrderIds` (those orders, to be closed with no refund).
- `withLoss(lines, lost, owed)`: returns the origin's lines after a loss.
  - Lost units come off `shippedQuantity`, floored at 0.
  - Owed units also come off `quantity`.
  - Lines left with `quantity <= 0` are dropped.
- `planRestoration(shipment, orders)`: all-or-nothing check of whether a lost shipment may be recorded as arrived. It returns a `Restoration`, or `undefined` if:
  - the origin order is missing;
  - any owed units on orders linked by `sourceShipmentId` were shipped or canceled;
  - the origin no longer has the shelf-covered part open.
- `withRestoration(lines, shipment, restoration)`: adds shipped units back to `shippedQuantity` and owed units back to `quantity`. A line the loss dropped is recreated with the title from the shipment.
- `OwedDate` and `owedDateOf(restockDates, now, defaultDays)`: returns the latest restock date if every product has one in the future. Otherwise it returns `now + defaultDays` with `defaulted: true`.
- `sumOf` (private): sums a per-line measure for one product across orders.

## Relationships
- Imports `DAY_MS` from `src/domain-primitives/time.ts` and `FulfillmentOrderKind` and `ShipmentStatus` from `src/types/index.ts`.
- Uses `shipmentLifecycle` from `src/modules/delivery/domain/lifecycle.ts` for the `'lose'` transition check.
- Uses `plainLine`, `remainingOfLine`, `FulfillmentLine` and `ProductQuantity` from `src/modules/delivery/domain/fulfillment.ts`.
- `src/modules/delivery/services/lost.ts` refuses on `losable`. `src/modules/delivery/services/actions.ts` uses it for the `markLost` flag, so the two share one rule. The other services listed as neighbors (`found.ts`, `owed.ts`, `reship.ts`) are likely callers of the plan and line helpers. The file itself doesn't show this.
- Tested in `src/modules/delivery/tests/unit/lost.test.ts`. The `fulfillment.test.ts` and `reship.test.ts` unit tests are also neighbors.

## Notes
- `withLoss` reduces `quantity` only by owed units, so returnable and refundable amounts never exceed what was bought.
- `planRestoration` requires `owedOpen === owedQuantity` for each product. This means nothing owed was shipped or canceled, and the shelf part (`shipment quantity − owed quantity`) must still be open on the origin.
- `owedDateOf` falls back to the default if any product lacks a future restock date, not only when all do.
