---
source: src/modules/delivery/services/lost.ts
source_sha256: b99cfc7adc47104e23036c8eaa5387cd6f954704f1f34ff7896b5783a72c8d50
context_sha256: 13eed4b0848273f204bcbbe505d63c9e757ee2a8719ff7155e891348a8c638c3
generated_at: 2026-12-15T06:13:13.179291+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/lost.ts

## Purpose
Implements the staff act of reporting a shipment lost or damaged in transit. The shipment becomes `lost`, and its units are open again on the same fulfillment order. They ship again through the ordinary flow, with no new order, invoice or revenue. The stock hold is topped up, and any quantity the shelf can't cover is owed through a new fulfillment order on hold for stock. All of this commits in one transaction, together with the order summary, the order's step back to `processing`, and the `shipment.lost` announcement.

## Key elements
- `LostInput`: request shape with `reason` (`ShipmentLostReason`), an optional `note` (free text for colleagues, never mailed) and an optional `message` (a sentence for the buyer, mailed and shown on their order).
- `markShipmentLost(shipmentId, input, authContext, context)`: the exported entry point. It runs `lostAct` through `runAct`. If the act is refused, it returns the rejection. On success it:
  - records an audit entry (`ADMIN_SHIPMENT_LOST`, target type `order`);
  - refreshes the shelf for the shipment's products;
  - reloads the order;
  - returns the shipment view wrapped with `generateSuccess`.
- `lostAct` (internal): the transactional body. In order, it:
  1. Loads the shipment, the order and the origin fulfillment order, refusing with a "missing" refusal if any is absent.
  2. Checks `losable(shipment, canRecordArrival(order.status))`.
  3. Marks the shipment lost via `shipmentRepository.markLost`.
  4. Calls `orderService.topUpStock` and computes the `owed` quantities.
  5. Reopens the origin order's lines with `withLoss` and recomputes the status with `statusOfLines`. It saves them with an optimistic `claim` on the revision.
  6. If anything is owed, gets a `promiseFor` and calls `createOwedFulfillmentOrder`.
  7. Calls `reportProgress`.
  8. Calls `orderService.reopenForFulfillment`.
  9. Calls `announceLost`.
- `refuseNotLosable`: shared 409 refusal with `DELIVERY_NOT_LOSABLE` and the message key `delivery.not-losable`.

## Relationships
- `./act`: supplies `runAct` (the transaction wrapper), `refuse` and `refuseMissing`.
- `./owed`: supplies `promiseFor` and `createOwedFulfillmentOrder` for the part the shelf can't cover.
- `./announce`: `announceLost` sends the loss notification.
- `./progress`: `reportProgress` updates the order's fulfillment summary.
- `./found`: `viewShipmentOf` builds the response view.
- `../domain`: provides the pure rules `losable`, `withLoss`, `statusOfLines` and the `ProductQuantity` type.
- `../repository`: `shipmentRepository` and `fulfillmentOrderRepository` handle persistence.
- `../model`: supplies the `ShipmentDocument` type.
- `../audit`: supplies `deliveryAuditActions`.
- `@infrastructure/observability/audit`: supplies `recordAudit`.
- `@infrastructure/http/response`: supplies `generateSuccess`, `ResponseSuccess` and `ResponseReject`.
- `@modules/orders`: `orderService` (`readOrder`, `topUpStock`, `reopenForFulfillment`, `refreshShelf`, `getById`) and `canRecordArrival`.

## Notes
- The audit metadata holds only `shipmentId` and `reason`. The free-text `note` is deliberately kept out of the operator log.
- Every failure to be reportable (wrong state, a lost write race on the shipment, a failed `claim`, or a failed order reopen) maps to the same 409 `DELIVERY_NOT_LOSABLE`. Missing records use separate "not found" refusals.
- The audit entry, shelf refresh and view building happen after the transaction commits, not inside it.
