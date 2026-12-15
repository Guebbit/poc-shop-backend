---
source: src/modules/delivery/services/ship.ts
source_sha256: 0b1c2cdf4f60a40e886842269528d9fbb363487fe866955cff413f462357834d
context_sha256: b0b2673461512890d48cac21c171f058047164f4dae085e29a9b2ae0cc2e4eb5
generated_at: 2026-12-14T12:34:27.836241+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/ship.ts

## Purpose
Implements the "shipping door": staff cutting a shipment from a fulfillment order. All state changes commit in one transaction. These are the order's lines, the shipment, the units leaving the shelf, the order's summary and status (when nothing is left behind), and the shipped event. The audit row and shelf refresh follow the commit. A `paid` order can also ship, because the act makes the `paid → processing` move itself. Nothing ships from `on_hold`.

## Key elements
- **`ShipInput`**: input type with optional `lines` (a `ProductQuantity[]`; absent means everything remaining) and optional `trackingCode`.
- **`shipFulfillmentOrder(fulfillmentOrderId, input, authContext, context)`**: the only export.
  - It computes `mayStart` before the transaction opens, so a retried transaction can't change the verdict.
  - It runs `shipAct` through `runAct`.
  - On refusal, it calls `auditUnearnedStart` and returns the reject.
  - On success, it runs `afterShipped` and returns `generateSuccess(viewShipment(...), 201)`.
- **`shipAct`** (internal): the transactional body.
  1. Reads the fulfillment order and its order with `readWithOrder`.
  2. Gates the order with `gateOrderForShipment(order.status, mayStart)`.
  3. Gates the fulfillment order.
  4. Cuts the shipment with `cutShipment`. It passes `forced: false`, `delivered: false` and `takeStock: true`.
  5. Calls `startFulfillment`, `reportProgress` and `settleOrder`.
  6. Calls `announceShipped` with the remaining units.
- **`gateFulfillmentOrder`** (internal): refuses with 409 `DELIVERY_NOT_PHYSICAL` if the kind isn't `physical`. It refuses with 409 `DELIVERY_NOT_SHIPPABLE` if `isShippable` fails. It refuses with 422 `DELIVERY_LINES_INVALID` if `checkShipLines` fails. Otherwise it returns the validated lines.
- **`afterShipped`** (internal): refreshes the shelf for the shipped product IDs, then records the `ADMIN_ORDER_SHIPPED` audit entry. The entry targets the order and carries `shipmentId` in its metadata.

## Relationships
- **`./act`**: supplies `runAct` (the transaction wrapper and refusal result), `readWithOrder` and `refuse`.
- **`./ship-gate`**: supplies `mayStartFulfillment`, `gateOrderForShipment` and `auditUnearnedStart`, which handle the start-permission and order-status checks.
- **`./cut`**: `cutShipment` creates the shipment and takes stock.
- **`./progress`**: `startFulfillment`, `reportProgress` and `settleOrder` update order state and summary.
- **`./announce`**: `announceShipped` announces the shipment within the transaction.
- **`./actions`**: `viewShipment` builds the response body.
- **`../domain`**: `checkShipLines`, `isShippable` and the `ProductQuantity` type.
- **`../model`**: the `FulfillmentOrderDocument` and `ShipmentDocument` types.
- **`../audit`**: `deliveryAuditActions`.
- **`@modules/orders`** (`src/modules/orders/index.ts`): provides the order service used for the shelf refresh and the `OrderDocument` type.
- **`@infrastructure/http/response`**: `generateSuccess` and the response types.
- **`@infrastructure/observability/audit`**: `recordAudit`.
- **`./index`** (the services barrel) is a graph neighbor, but the file itself shows no interaction with it.

## Notes
- The caller needs both `update:Shipment` and `start:Shipment` to ship from a `paid` order, because the act performs the `start` move itself.
- The mail and audit row are written after commit. The buyer's mail rides on the shipped event.
- `afterShipped` runs outside the transaction, so a failure there doesn't roll back the shipment.
