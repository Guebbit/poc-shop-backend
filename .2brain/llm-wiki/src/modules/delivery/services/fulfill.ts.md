---
source: src/modules/delivery/services/fulfill.ts
source_sha256: 970b9c2435aaa43a8527f7f78bd611684a3eea8cba92f936f4eb76e898c456ad
context_sha256: 4566edc010a1245c13a879d248b7a32b280f33f67238d26bbd3a96e0c936f6ca
generated_at: 2026-12-14T12:32:44.695965+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/fulfill.ts

## Purpose
Implements the "digital act": fulfilling a `digital` fulfillment order that has no parcel to carry. It cuts a shipment with no tracking that is created and delivered in the same write. When nothing else remains or is still out, it completes the order in the same transaction. The order's withdrawal clock is counted from payment (digital content, Art. 9(2)(c)).

## Key elements
- `fulfillFulfillmentOrder(fulfillmentOrderId, authContext, context)` is the only export.
  - It decides `mayStart` (whether the caller holds `start:Shipment`) before the transaction opens, via `mayStartFulfillment`.
  - It runs `fulfillAct` through `runAct`.
  - If the act is refused, it calls `auditUnearnedStart` and returns the reject.
  - On success it refreshes the shelf for the shipment's product ids and records a `ADMIN_ORDER_FULFILLED` audit entry (target `order`, metadata `shipmentId`).
  - It then returns `generateSuccess(viewShipment(...))`.
- `fulfillAct` (internal) is the transactional body. In order, it:
  - reads the fulfillment order and its order with `readWithOrder`;
  - gates the order status with `gateOrderForShipment`;
  - refuses with 409 `DELIVERY_NOT_DIGITAL` if `kind !== 'digital'`;
  - refuses with 409 `DELIVERY_NOT_SHIPPABLE` if `!isFulfillable`;
  - cuts a shipment for the remainder lines (`forced: false`, `delivered: true`, `takeStock: true`);
  - calls `startFulfillment`, `reportProgress` and `settleOrder`;
  - calls `announceShipped` and then `announceDelivered`.
- `Fulfilled` (internal interface) is the `{ shipment, order }` pair that a committed act returns.

## Relationships
- `./act`: supplies `runAct` (transaction and refusal wrapper), `readWithOrder` and `refuse`.
- `./cut`: `cutShipment` creates the shipment.
- `./ship-gate`: `gateOrderForShipment`, `mayStartFulfillment` and `auditUnearnedStart` control who may start fulfillment and when.
- `./progress`: `startFulfillment`, `reportProgress` and `settleOrder` move the order's state.
- `./announce`: `announceShipped` and `announceDelivered` publish the two events.
- `./actions`: `viewShipment` builds the response payload with the caller's `actions`.
- `../domain`: `isFulfillable` and `remainderLines`.
- `../audit`: `deliveryAuditActions`.
- `../model`: `ShipmentDocument` type.
- `@modules/orders` (`src/modules/orders/index.ts`): provides the `OrderDocument` type and the order service used for the shelf refresh.
- `@infrastructure/http/response`: `generateSuccess`, `ResponseSuccess` and `ResponseReject`.
- `@infrastructure/observability/audit`: `recordAudit`.

## Notes
- `mayStart` is computed before the transaction on purpose. A retried transaction must not change the verdict.
- From `paid`, the act performs the `start` move itself. `startFulfillment` runs before the summary (`reportProgress`) and the settle read the order.
- The shelf refresh and the success audit run after the transaction, so they are not part of it.
- The audit entry is recorded only on success. Refusals go through `auditUnearnedStart` instead.
