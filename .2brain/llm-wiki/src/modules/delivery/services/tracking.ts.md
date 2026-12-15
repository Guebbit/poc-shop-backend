---
source: src/modules/delivery/services/tracking.ts
source_sha256: 5c89403ce331ccc9a8b9b12c2c722ced97a55e9ad28b9a97d6fd0dcff98566c1
context_sha256: c2ab34d20569d4f447e8b8739853f16d0798080a0d60aa063edc9aaccaa6f76f
generated_at: 2026-12-14T12:34:41.678599+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/tracking.ts

## Purpose
Implements setting or correcting a shipment's tracking code. It is allowed at any time after the parcel has left, including delivered and lost shipments, because the code matters most later as evidence in "never arrived" disputes. Digital fulfillments have no carrier and so can't have a code. When the code changes, the buyer is emailed.

## Key elements
- `editShipmentTracking(shipmentId, trackingCode, authContext, context)` is the only export. It returns `ResponseSuccess<Shipment> | ResponseReject`. The flow is:
  1. Load the shipment with `shipmentRepository.findById`. If it is missing, reject with 404 (`delivery.shipment-not-found`).
  2. If `kind` isn't `FulfillmentOrderKind.physical`, reject with 409 and `ERROR_CODES.DELIVERY_NOT_PHYSICAL`.
  3. Load the order with `orderService.getById`. If it is missing, reject with 404 (`delivery.order-not-found`).
  4. If `trackingCode` is `undefined` (a merge patch with no field), write nothing and return the current shipment view.
  5. Otherwise call `shipmentRepository.setTrackingCode`. If it returns nothing, reject with 404. If it returns a shipment, run `afterEdited` and return the updated view.
- `afterEdited` (private) records the audit entry, then mails the buyer if the code changed.
- `trackingAuditMetadata` (private) returns `{ shipmentId }`. When the code actually changed, it also adds `changes.trackingCode` built with `fieldChange(before, after)`.

## Relationships
- `../repository` (`shipmentRepository`): reads the shipment and writes the new code.
- `@modules/orders` (`orderService`): fetches the parent order, which is needed to build the view.
- `./found` (`viewShipmentOf`): builds the returned shipment view from the shipment, the order and `authContext`. The view carries the response's `actions`.
- `./notify` (`mailTrackingChanged`): sends the buyer notice.
- `../audit` (`deliveryAuditActions`), `@infrastructure/observability/audit` (`recordAudit`) and `@infrastructure/observability/audit-changes` (`fieldChange`): audit logging.
- `@infrastructure/http/response` (`generateSuccess`, `generateReject`) and `@infrastructure/i18n` (`t`): response envelopes and localized messages.
- `../model` (`ShipmentDocument`) and `@types` (`AuthContext`, `CallerContext`, `Shipment`, `FulfillmentOrderKind`): types and the kind enum.

## Notes
- An audit entry is recorded on every write, even when the code is unchanged. Only a changed code adds `changes` to the metadata and sends mail.
- The notice variant depends on the previous code. A falsy previous code gives `'added'`, and any existing code gives `'corrected'`.
- The audit entry targets the order (`targetType: 'order'`, `targetId: orderId`), not the shipment. The shipment ID is in the metadata.
- There is no status check, so any status passes as long as the shipment is physical.
- The 404 check after `setTrackingCode` covers a shipment that disappears between the read and the write.
