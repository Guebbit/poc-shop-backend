---
source: src/modules/delivery/domain/index.ts
generated_at: 2026-12-14T12:29:12.162254+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/domain/index.ts

## Purpose
Barrel file for the delivery domain layer. It re-exports the domain rules (lifecycle, rates, fulfillment, holds, lost shipments, reships, tracking, preorders) so they can be imported without pulling in the module's HTTP surface. The header comment points to `docs/understand/domain-layer.md#the-rule-enforced-by-lint` for the lint rule behind this.

## Key elements
Pure re-exports, with no logic of its own. Grouped by source file:

- **`lifecycle`**: `shipmentLifecycle`, `SHIPMENT_EVENTS`, type `ShipmentEvent`.
- **`hold-notice`**: `holdNoticeOf`, `holdNeedsBuyerNotice`.
- **`rates`**: `SHIPPING_METHODS`, `findShippingMethod`, `priceShipping`, `quoteMethod`, `methodFitsWeight`, `cheapestStandardShipping`, type `StaticShippingMethod`.
- **`fulfillment`**:
  - Line and order helpers: `groupOrderLines`, `remainingOf`, `remainingOfLine`, `remainderLines`, `statusOfLines`, `summarize`.
  - Ship-line checks and updates: `checkShipLines`, `withShipped`, `withRemainderCanceled`.
  - Predicates: `isShippable`, `isFulfillable`, `isHoldable`, `isReleasable`.
  - Types: `FulfillmentLine`, `FulfillmentOrderDraft`, `FulfillmentReport`, `GroupableLine`, `ProductQuantity`, `WaitCause`, `ShipLinesVerdict`, `SummaryInputs`, `ActionCandidate`.
- **`lost`**: `losable`, `withLoss`, `withRestoration`, `planRestoration`, `owedDateOf`, plus types `LosableShipment`, `LostShipmentFacts`, `OwedDate`, `Restoration`, `RestorableFulfillmentOrder`.
- **`reship`**: `planReopening`, `shareOwed`, plus types `ReopenableFulfillmentOrder`, `Reopening`.
- **`tracking`**: `isAwaitingTracking`, type `TrackingFacts`.
- **`preorder`**:
  - Judgements: `judgeSlip`, `judgeMove`.
  - Dates and timing: `expectedDateOf`, `expectedDateOfWaiting`, `needsDueNotice`, `DUE_NOTICE_LEAD_MS`, `slippedDays`, `promisedAfterNotice`.
  - Board state: `boardStateOf`, `isLate`.
  - Types: `BoardFacts`, `MoveFacts`, `SlipFacts`, `SlipVerdict`, `SweepFacts`.

## Relationships
- Re-exports from the eight sibling domain files: `lifecycle.ts`, `hold-notice.ts`, `rates.ts`, `fulfillment.ts`, `lost.ts`, `reship.ts`, `tracking.ts` and `preorder.ts`.
- This file doesn't show which of the other neighbors (`src/modules/delivery/index.ts`, `model.ts`, `presenter.ts`, `repository.ts`, and `services/actions.ts`, `announce.ts`, `cancel-remainder.ts`, all under `src/modules/delivery/`) import it, or what they take from it.

## Notes
- The file sets the module's domain boundary. Each new domain file has to be re-exported here to be reachable through it.
- Type exports use `export type`, so they are erased at runtime.
