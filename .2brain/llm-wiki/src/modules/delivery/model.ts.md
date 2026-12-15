---
source: src/modules/delivery/model.ts
source_sha256: 27aee997b3aac2dd5c9d9c20a44123937e2f52599902ddc803823dc24d6c6a0a
context_sha256: bf70acb27552a43a3d5d18d848eb2eb04e241b8cea70685260ab173a8a348d9a
generated_at: 2026-12-14T12:30:26.282352+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/model.ts

## Purpose
Defines the Mongoose models for delivery's two records: the **fulfillment order** (a group of an order's lines that should leave together, made by rule when the order is paid) and the **shipment** (what actually left, at one time, with one tracking code). Each is made unique per order by a `{ orderId, number }` index, so creation is idempotent at the database level. Shipment statuses mirror the tail of the order lifecycle, because tracking code and delivery timestamp are carrier facts the order has no field for.

## Key elements
- `FulfillmentOrderDocument` / `FulfillmentOrderModel`: document and model types for a fulfillment order. Fields:
  - **Identity and contents:** `orderId`, `number`, `kind`, `lines`.
  - **Status and holds:** `status`, `holdReason`, `heldAt`, `holdNote`, `holdMessage`.
  - **Waiting for stock:** `cause`.
  - **Dates:** `defaulted`, `agreedAt`, `promisedAt`, `expectedAt`, `lastNoticeAt`, `dueNoticeFor`.
  - **Cancellation and links:** `cancelReason`, `sourceShipmentId`.
  - **Concurrency:** `revision`.
- `FulfillmentOrderLine`: alias of `FulfillmentLine` from `./domain`. The embedded schema adds `shippedQuantity` and `canceledQuantity` (both default 0).
- `ShipmentDocument` / `ShipmentModel` / `ShipmentLineDocument`: shipment types. Fields:
  - **Identity and contents:** `orderId`, `fulfillmentOrderId`, `number`, `kind`, `lines`.
  - **Carrier facts:** `trackingCode`, `status`.
  - **Destination:** `destination`, an encrypted copy of the order's address taken at the cut.
  - **Other:** `forced`, `shippedAt`, `deliveredAt`.
  - **Loss:** `lostAt`, `lostReason`, `lostNote`, `lostMessage`.
- `fulfillmentOrderSchema` / `shipmentSchema`: the exported Mongoose schemas, both with timestamps.
- `fulfillmentOrderModel` (registered as `FulfillmentOrder`) and `shipmentModel` (registered as `Shipment`): the compiled models.
- `applyFulfillmentOrderTransform` / `applyShipmentTransform`: built with `applySerialization`. They map `_id` to `id` and drop `__v` for the repository factory's lean reads.
- Indexes on fulfillment orders:
  - Unique `{ orderId, number }`.
  - `{ status, holdReason, 'lines.productId' }`: finds orders waiting on a product when its release date moves.
  - `{ status, holdReason, expectedAt }`: the daily sweep.
  - Sparse `{ sourceShipmentId }`: finds what a lost parcel left owing.
  - `{ expectedAt, _id }` and `{ 'lines.productId' }`: the preorder board's order and product filter.
- Indexes on shipments: unique `{ orderId, number }` and `{ fulfillmentOrderId }`.

## Relationships
- Imports `postalAddressPaths` from `src/infrastructure/persistence/postal-address-paths.ts` to build the embedded `destinationSchema`. Each address field is an encrypted string.
- Imports `applySerialization` from `src/infrastructure/persistence/serialize.ts` for the two transforms.
- Imports `FulfillmentLine` and `WaitCause` types from `./domain`, which holds the rules, including `statusOfLines`. `status` is derived from the lines and the hold on every write.
- `./repository` holds the queries and `./services` holds the rules, per the file's own comments. The service files (`act`, `actions`, `announce`, `board`, `cut`, `deliver`, `found`), `presenter.ts` and `index.ts` are graph neighbors that consume these models and types.
- `scenarios/flows/backdate.ts` is also a graph neighbor.

## Notes
- `revision` counts every write. A shipment or a cancel claims a fulfillment order by matching it, so two racing claims on the same remainder cannot both land.
- `holdReason` is present exactly while `status` is `on_hold`. `heldAt` is set with it and is never set for `awaiting_stock`. `cause` is present exactly when the order waits for stock, and an absent value reads as `preorder`.
- `holdNote` and `lostNote` are staff free text (max 1000 chars) and are reaped. `holdMessage` and `lostMessage` (max 500 chars) are written for the buyer and kept with the order, so they are never reaped. A release drops `holdMessage` along with the hold.
- A shipment's `destination` is stored encrypted under the shipment's `_id` (via `./pii`). It is absent for a pickup or digital fulfillment, and wiped when the order's own address is redacted.
- `defaulted` marks a 30-day default promise. A later change to the catalogue's date leaves such an order alone.
- `promisedAt` starts as `agreedAt` and tracks the date the buyer currently holds. The next slip's consent reminder is measured against it.
- `lostAt` and `lostReason` are kept if a lost shipment turns up and is then delivered.
- Embedded line and destination schemas use `_id: false`.
- `cause` is enforced with an inline enum (`'preorder'`, `'backorder'`), not a shared enum type.
