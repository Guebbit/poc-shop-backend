---
source: src/modules/delivery/services/cut.ts
source_sha256: 4432e754e4d56a3344c333c6b5bcfc114963efc5467dc5816b3c79a1d84fd682
context_sha256: 9126b0405aee5d841e8e2eebb758cb60be69c0a103e14592a431178c5e8172d5
generated_at: 2026-12-14T12:32:27.927871+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/cut.ts

## Purpose
Writes one shipment from a fulfillment order inside the caller's transaction. It is the shared write behind staff shipping, the digital fulfillment, and admin status overrides that bring shipments in step. The fulfillment order is claimed by its revision, so two acts racing the same remainder cannot both succeed.

## Key elements
- **`CutInput`**: the input to a cut.
  - `fulfillmentOrder` is the act's snapshot of the order.
  - `lines` are the lines to ship, already checked against what remains.
  - `trackingCode` is optional.
  - `forced` marks a step that staff skipped or an override recorded.
  - `delivered` makes the shipment born `delivered` instead of `shipped`.
  - `at` is the time used for `shippedAt`, and for `deliveredAt` when `delivered` is set.
  - `takeStock` says whether to decrement stock.
- **`Cut`**: the result, holding the created `shipment` and the updated `fulfillmentOrder`.
- **`cutShipment(input, session)`**: the only export besides the types. It runs these steps in order:
  1. Claims the fulfillment order at its current `revision`. The claim writes the new lines (`withShipped`) and a status from `statusOfLines`, and unsets `holdReason` and `holdNote`.
  2. Pre-allocates the shipment `_id`.
  3. Builds the encrypted destination.
  4. Gets the next shipment number for the order.
  5. Inserts the shipment.
  6. Takes the units off the shelf through the orders service if `takeStock` is true.
- `destinationFor` (internal): for `physical` fulfillment orders, reads the order, takes its shipping address and encrypts it with `encryptDestination`. It returns `undefined` for digital orders or when the order has no address.
- `writeShipment` (internal): inserts the shipment row with order and fulfillment-order ids, number, kind, status, lines, `forced`, `shippedAt`, and optional `trackingCode`, `deliveredAt` and `destination`. Each line's title is copied from the fulfillment order, falling back to `''`.

## Relationships
- **`./act`**: supplies `refuse`. A failed claim throws a 409 refusal with a delivery "not shippable" error code. The doc comment describes this as `ActRefusal`. `cutShipment` runs inside the act's transaction.
- **`../domain`**: supplies `statusOfLines`, `withShipped` and `ProductQuantity`.
- **`../repository`**: supplies the fulfillment order repository, used to claim the fulfillment order, and the shipment repository, used to create the shipment and allocate its number.
- **`../model`**: provides the `FulfillmentOrderDocument` and `ShipmentDocument` types.
- **`../pii`**: provides `encryptDestination`.
- **`@modules/orders`**: the order service is used to read the order, get its shipping address, and take stock for the shipped lines.
- **`@types`**: provides `FulfillmentOrderKind`.
- **Callers**: the module doc names staff shipping, the digital fulfillment and the override sync. The neighbors `ship.ts`, `fulfill.ts` and `override-sync.ts` fit those roles, but the file itself does not import or name them.

## Notes
- The shipment `_id` is allocated before the destination is encrypted because the ciphertext is bound to that id.
- The reads and writes run one after another on purpose. A transaction session does not support parallel operations.
- `takeStock: false` is for when stock was already taken elsewhere, such as an override.
- Shipping clears any hold on the fulfillment order. This lets an override ship what staff had held back.
- `lines` are not validated here. The caller must have checked them against what remains.
