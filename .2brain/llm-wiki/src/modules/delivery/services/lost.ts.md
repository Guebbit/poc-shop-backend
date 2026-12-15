---
source: src/modules/delivery/services/lost.ts
generated_at: 2026-12-14T12:33:03.723694+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/lost.ts

## Purpose
Implements the staff act of reporting a shipment lost or damaged in transit. The shipment becomes `lost`, and its units are reopened on the same fulfillment order, so they ship again without a new order, invoice or revenue. The stock hold is topped up. Any quantity the shelf can't cover becomes a new owed fulfillment order on hold for stock. Everything commits in one transaction, together with the order's summary, its step back to `processing`, and `shipment.lost`.

## Key elements
- `LostInput`: the request payload. It holds `reason` (`ShipmentLostReason`), an optional internal `note` (never mailed) and an optional buyer-facing `message` (mailed and shown on the order).
- `refuseNotLosable` (private): throws a 409 `DELIVERY_NOT_LOSABLE` refusal (`delivery.not-losable`). Every "can't be reported" path shares it.
- `lostAct` (private): the transactional body. In order, it:
  - loads the shipment, the order and the origin fulfillment order, refusing with a missing-resource error if any is absent;
  - checks `losable(found, canRecordArrival(order.status))`;
  - calls `shipmentRepository.markLost`;
  - calls `orderService.topUpStock`, and treats the lines with `owed > 0` as owed;
  - reopens the lines with `withLoss` and recomputes the status with `statusOfLines`;
  - applies both through `fulfillmentOrderRepository.claim`, using optimistic `revision` control (a failed claim is a 409 `DELIVERY_NOT_LOSABLE`);
  - creates an owed fulfillment order via `promiseFor` and `createOwedFulfillmentOrder` when something is owed;
  - runs `reportProgress`, then `orderService.reopenForFulfillment`;
  - calls `announceLost`.
- `markShipmentLost` (exported): the entry point. It runs `lostAct` through `runAct`, and on refusal returns the reject. On success it records an audit entry, refreshes the shelf for the shipment's products, re-reads the order, and returns the shipment view wrapped by `generateSuccess`.

## Relationships
- `src/modules/delivery/services/act.ts`: supplies `runAct` (the transaction wrapper), `refuse` and `refuseMissing`.
- `src/modules/delivery/services/owed.ts`: supplies `promiseFor` and `createOwedFulfillmentOrder` for the part of the loss that stock can't cover.
- `src/modules/delivery/services/announce.ts`: `announceLost` sends the buyer-facing notification, with owed items and expected date.
- `src/modules/delivery/services/progress.ts`: `reportProgress` updates the order's progress summary within the same session.
- `src/modules/delivery/services/found.ts`: `viewShipmentOf` builds the response view.
- `src/modules/delivery/domain/index.ts`: the `../domain` import supplies the pure rules `losable`, `withLoss`, `statusOfLines` and the `ProductQuantity` type. `domain/fulfillment.ts` and `domain/lost.ts` are neighbors in the same domain layer, though the file's imports go through the index.
- `src/modules/delivery/repository.ts`: `shipmentRepository` (`findInSession`, `markLost`) and `fulfillmentOrderRepository` (`findInSession`, `claim`).
- `src/modules/delivery/model.ts`: `ShipmentDocument` type.
- `src/modules/delivery/audit.ts` and `src/infrastructure/observability/audit.ts`: the delivery module's audit actions (the `ADMIN_SHIPMENT_LOST` action) and `recordAudit`.
- `src/infrastructure/http/response.ts`: `generateSuccess`, `ResponseSuccess`, `ResponseReject`.
- `@modules/orders` (not a listed neighbor): `orderService` (`readOrder`, `topUpStock`, `reopenForFulfillment`, `refreshShelf`, `getById`) and `canRecordArrival`.
- `src/modules/delivery/services/index.ts` and `src/modules/delivery/tests/unit/fulfillment.test.ts` are graph neighbors. Nothing in this file shows how they use it.

## Notes
- All refusals are evaluated from the transaction's snapshot, before any write lands.
- The audit entry is recorded only after the transaction commits. Its metadata holds `shipmentId` and `reason` only. The free-text `note` is deliberately kept out of the operator log.
- Shelf refresh and the final order re-read happen outside the transaction. If the fresh order isn't found, the response falls back to the order read inside the act.
- Titles for owed lines come from the shipment's lines, with `''` as the fallback.
