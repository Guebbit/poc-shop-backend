---
source: src/modules/delivery/domain/index.ts
source_sha256: 07f54c8fe3e1f7052d745dbb5899f64225f498b2d8366a42c1a117c53b8b226d
context_sha256: 0e94eb39676b0643b5cecce4d9ddfbd5a6dea8dc6920781547279b8b1eadb93d
generated_at: 2026-12-15T06:12:46.329472+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/domain/index.ts

## Purpose
Barrel file for the delivery domain layer. It re-exports the module's business rules and their types from the individual domain files, so other code can import them without pulling in the module's HTTP surface. Its header comment points to `docs/understand/domain-layer.md#the-rule-enforced-by-lint` for the lint rule that governs this.

## Key elements
This file contains no logic of its own, only re-exports grouped by source file:
- **`./lifecycle`**: `shipmentLifecycle`, `SHIPMENT_EVENTS`, type `ShipmentEvent`.
- **`./hold-notice`**: `holdNoticeOf`, `holdNeedsBuyerNotice`.
- **`./rates`**: `SHIPPING_METHODS`, `findShippingMethod`, `priceShipping`, `quoteMethod`, `methodFitsWeight`, `cheapestStandardShipping`, type `StaticShippingMethod`.
- **`./fulfillment`**:
  - Line grouping and remaining quantities: `groupOrderLines`, `remainingOf`, `remainingOfLine`, `remainderLines`.
  - Status and checks: `statusOfLines`, `checkShipLines`, `summarize`.
  - State transitions: `withShipped`, `withRemainderCanceled`.
  - Predicates: `isShippable`, `isFulfillable`, `isHoldable`, `isReleasable`.
  - Types: `FulfillmentLine`, `FulfillmentOrderDraft`, `FulfillmentReport`, `GroupableLine`, `ProductQuantity`, `WaitCause`, `ShipLinesVerdict`, `SummaryInputs`, `ActionCandidate`.
- **`./lost`**: `losable`, `withLoss`, `withRestoration`, `planRestoration`, `owedDateOf`, plus the types `LosableShipment`, `LostShipmentFacts`, `OwedDate`, `Restoration`, `RestorableFulfillmentOrder`.
- **`./reship`**: `planReopening`, `shareOwed`, types `ReopenableFulfillmentOrder`, `Reopening`.
- **`./tracking`**: `isAwaitingTracking`, type `TrackingFacts`.
- **`./preorder`**: `judgeSlip`, `judgeMove`, `expectedDateOf`, `expectedDateOfWaiting`, `needsDueNotice`, `DUE_NOTICE_LEAD_MS`, `slippedDays`, `promisedAfterNotice`, `boardStateOf`, `isLate`, plus the types `BoardFacts`, `MoveFacts`, `SlipFacts`, `SlipVerdict`, `SweepFacts`.

## Relationships
- Re-exports from the eight sibling files `lifecycle.ts`, `hold-notice.ts`, `rates.ts`, `fulfillment.ts`, `lost.ts`, `reship.ts`, `tracking.ts` and `preorder.ts`.
- The other graph neighbors (`src/modules/delivery/index.ts`, `model.ts`, `presenter.ts`, `repository.ts`, and `src/modules/delivery/services/actions.ts`, `announce.ts` and `cancel-remainder.ts`) sit in the wider delivery module. This file doesn't show how or whether they import it.

## Notes
- Type exports use `export type`, so they are erased at compile time.
- Adding a new domain file's public API to the barrel means editing this file by hand, since the exports are listed explicitly rather than with `export *`.
