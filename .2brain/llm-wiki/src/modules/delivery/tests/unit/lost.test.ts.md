---
source: src/modules/delivery/tests/unit/lost.test.ts
source_sha256: 2b9e6caf380bdf2942b2c6c7b809d79176140088e87b1f749b17bfdc53a310a1
context_sha256: 64eb5a940d645e0d8f1b267995c21c689b512defa830d8668e225d1112179138
generated_at: 2026-12-14T12:37:18.160640+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/unit/lost.test.ts

## Purpose
Unit tests for the pure domain arithmetic of a lost parcel. They cover what a loss does to the origin fulfillment order's lines, when a parcel turning up may be recorded (all or nothing), what restoring it puts back, and what date the owed units are promised for. Nothing is mocked and no I/O happens, because everything under test comes from the delivery domain.

## Key elements
- **Helpers**
  - `line(productId, quantity, fields?)` builds a `FulfillmentLine` with nothing shipped or canceled unless overridden.
  - `shipment(...units)` builds `LostShipmentFacts` with id `s1` and origin order `fo1`.
  - `origin(lines)` builds the origin order `fo1`.
  - `owedOrder(lines)` builds order `fo2` with `sourceShipmentId: 's1'`.
- **`losable`**
  - A shipped physical parcel can be reported lost only while its order can still record an arrival.
  - It is refused for `delivered` or `lost` parcels, for digital fulfillments, and when the order can't record an arrival.
- **`withLoss`**
  - Every lost unit comes off `shippedQuantity`, and the owed units also come off `quantity`.
  - Untouched lines are left alone.
  - A line whose units are all owed elsewhere is dropped, and `statusOfLines` then reads `'closed'`, not canceled.
  - `shippedQuantity` never goes below zero.
- **`planRestoration`**
  - It returns `{ shipped, owed, owedFulfillmentOrderIds }`, or `undefined` when restoration is refused.
  - It is refused if the replacement shipped (wholly or in part), if the remainder was canceled, if any owed unit was shipped or canceled, or if the origin order is missing.
  - It counts owed units across every order whose `sourceShipmentId` matches, including orders split off by a short delivery.
  - Orders owed to a different loss are ignored.
- **`withRestoration`**
  - It re-ships the units and moves the owed units back onto the origin.
  - It recreates a line the loss dropped, titled from the shipment.
  - It undoes `withLoss` exactly (round-trip test).
- **`summarize`**
  - A lost shipment counts as shipped but not as undelivered.
- **`owedDateOf`**
  - It takes the latest restock date when every product has a future date.
  - It falls back to the default promise (`defaulted: true`) when a product has no date or the date is already past.

## Relationships
- Imports `losable`, `owedDateOf`, `planRestoration`, `statusOfLines`, `summarize`, `withLoss`, `withRestoration` and the types `FulfillmentLine`, `LostShipmentFacts` and `RestorableFulfillmentOrder` from the delivery domain barrel (`src/modules/delivery/domain/index.ts`). The barrel presumably re-exports `src/modules/delivery/domain/lost.ts` and `src/modules/delivery/domain/fulfillment.ts`.
- Imports `FulfillmentOrderKind` and `ShipmentStatus` from `@types` (`src/types/index.ts`).
- The service-layer neighbors (`src/modules/delivery/services/lost.ts`, `fulfill.ts` and others) are not imported. This suite checks the rules on their own, away from those orchestrating services.
- `src/modules/delivery/tests/unit/fulfillment.test.ts` is a sibling unit suite for the related fulfillment domain.

## Notes
- Dates are fixed (`now = 2026-10-26T10:00:00Z`) so `owedDateOf` is deterministic.
- `withRestoration` tests build plans through `planRestoration` and assert them non-null with `!`.
