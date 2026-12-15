---
source: src/modules/delivery/services/actions.ts
source_sha256: 2ece712355a6cad2e80ccbf664633e671fb6fbec4332aa32524350dc9ff7afcf
context_sha256: 45f8917d90f0ad571a00c9e5403c47fba98f68552a8d4d8b72963a4eb3b175cd
generated_at: 2026-12-14T12:31:33.196893+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/actions.ts

## Purpose
Decides what a caller may do to a fulfillment order or a shipment, so clients don't re-derive the rules. Each flag requires the permission key for the act (for example `update:Shipment`), and a caller without it gets all `false`. The state-based half of each rule is pure and lives in `../domain`. This file adds the caller and the order.

## Key elements
- **`Standing`** is an interface with `staff` (caller holds `update:Shipment`) and `start` (caller holds `start:Shipment`, so shipping from `paid` makes the start move itself).
- **`standingOn(authContext)`** computes a `Standing` using `holds(callerForSubject(...))`. With no auth context (`undefined`), both flags are `false`.
- **`fulfillmentOrderActions(fulfillmentOrder, order, standing)`** returns `FulfillmentOrderActions`:
  - `ship` and `fulfill` need staff and `isOpenForShipment(order.status, standing.start)`, plus `isShippable` or `isFulfillable`.
  - `hold` and `release` need staff, `isAwaitingGoods(order.status)`, and `isHoldable` or `isReleasable`.
- **`shipmentActions(...)`** is not exported. It returns `ShipmentActions`:
  - `deliver` needs staff and `canRecordArrival(order.status)`. It also needs the lifecycle to allow `deliver`, or to allow `find` when `restorable` is true.
  - `update` is true for staff on a `physical` shipment.
  - `markLost` needs staff and `losable(shipment, canRecordArrival(order.status))`.
- **`viewFulfillmentOrder(...)`** returns the wire `FulfillmentOrder` for the caller, using `presentFulfillmentOrder` with the computed actions and `standing.staff`.
- **`viewShipment(shipment, order, authContext, restorable?)`** computes the standing, then delegates to `presentShipmentFor`.
- **`presentShipmentFor(shipment, order, standing, restorable?)`** returns the wire `Shipment` for a caller whose standing is already known. It passes `presentShipment` the actions, `isAwaitingTracking(shipment, order.shippingMethod)`, and `standing.staff`.

## Relationships
- `@kernel/permissions` (`callerForSubject`) and `@kernel/ability` (`holds`) supply the permission checks in `standingOn`.
- `../domain` supplies the pure state predicates: `isShippable`, `isFulfillable`, `isHoldable`, `isReleasable`, `isAwaitingTracking`, `losable` and `shipmentLifecycle`.
- `./ship-gate` supplies `isOpenForShipment`.
- `@modules/orders` supplies `canRecordArrival`, `isAwaitingGoods` and `OrderDocument`.
- `../model` supplies the `FulfillmentOrderDocument` and `ShipmentDocument` types.
- `../presenter` (`presentFulfillmentOrder`, `presentShipment`) builds the wire shapes from the computed actions.
- `restorable` is computed by the caller and relates to `./found`, which the JSDoc names for the case where every unit on a lost shipment is still open. This file only accepts the value.
- The JSDoc says the list read computes `Standing` once and calls `presentShipmentFor` per row.

## Notes
- `update` on a shipment ignores order status and shipment state. Per the inline comment, staff may fix the tracking code at any time, once and after arrival, on a physical parcel.
- A `lost` shipment can be marked delivered only when `restorable` is true. The default is `false`.
