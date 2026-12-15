---
source: src/modules/orders/domain/fulfillment.ts
source_sha256: 7828b1a313bc6383f313ef997c2e601701f28baa549ff0f1aa76e1b2bd72b49b
context_sha256: 686a19e83da51a25373ee23635e46f86a5b81016dffa784f5f546a1a77a21d1f
generated_at: 2026-12-15T06:19:30.007672+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/fulfillment.ts

## Purpose
Defines the fulfillment summary an order carries and the pure (no I/O) logic that reads it. The `orders` module can't import `delivery`, so `delivery` reports where the goods stand as one small record. Everything `orders` asks about the goods is derived from that record here.

## Key elements
- **`FulfillmentSummary`**: the record, with these fields:
  - `shipped`
  - `remaining`
  - `onHold`
  - `awaitingStock`
  - `undelivered`
  - optional `lastDeliveredAt`
- **`NO_FULFILLMENT`**: frozen default summary for orders with no fulfillment orders yet (all zeros, `shipped: false`).
- **`shipsAwaitedStock(to, summary)`**: true when moving to `shipped` or `delivered` while `awaitingStock > 0`. It is a consistency guard rather than a policy.
- **`SettlementMove`**: `'ship' | 'deliver' | 'complete' | 'undeliverable'`.
- **`settlementFor(status, summary)`**: returns the status move the summary makes due, or `undefined`.
  - Nothing is due while units remain or nothing has shipped.
  - With shipments still out, a `processing` order gets `ship`.
  - With nothing remaining and nothing out, `processing` gets `complete` if `lastDeliveredAt` is set, otherwise `undeliverable` (cancel, cause `lost`).
  - A `shipped` order gets `deliver`.
- **`fulfillmentStatusOf(status, summary)`**: the `OrderFulfillmentStatus` shown beside the order's status. The first match wins:
  1. If the status's trait doesn't follow the summary, use the trait's value.
  2. Something shipped and units remain: `partially_fulfilled`.
  3. Nothing shipped and every remaining unit held: `on_hold`.
  4. Otherwise, the trait's value.
- **`FulfillmentFilter`**: a Mongo filter expressed as plain data, so the domain needs no driver import.
- **`fulfillmentStatusFilter(wanted)`**: builds the query behind `GET /orders?fulfillmentStatus=`. It returns stored-status and `fulfillment.*` conditions that mirror `fulfillmentStatusOf`.

## Relationships
- **`src/modules/orders/domain/lifecycle.ts`**: supplies `isAwaitingGoods`, used for the `awaiting_shipment` filter.
- **`src/modules/orders/domain/status-traits.ts`**: supplies `ORDER_STATUS_TRAITS` (the per-status fulfillment traits) and `statusesWhere`.
- **`src/types/index.ts`**: provides `OrderStatus`, `OrderFulfillmentStatus`, and `OrderFulfillmentFilter`.
- **Other neighbors**: `src/modules/orders/domain/index.ts`, `src/modules/orders/model.ts`, the `services/*` files and the tests are listed as graph neighbors. They aren't visible in this file, so their exact use of these exports isn't documented here.
- **Override door**: per the doc comment, `shipsAwaitedStock` backs both the override refusal and the override menu.

## Notes
- The doc comment says the summary is written only through the orders service, and is recomputed inside the same transaction as the fulfillment-order write, so a stale read can't overwrite a newer one.
- The filter is derived from the same traits table as `fulfillmentStatusOf`, so the filter and the serialized value can't drift apart.
- `awaiting_shipment` is an aggregate. No row carries it as a value. It matches every status for which `isAwaitingGoods` is true.
- `EVERY_UNIT_HELD` uses `$expr` to compare `fulfillment.remaining` with `fulfillment.onHold`. `PARTIALLY_SHIPPED` and `EVERY_UNIT_HELD` are the filter forms of rows 2 and 3 above.
- `in_progress` and `unfulfilled` exclude summary-refined cases via `$nor` (`neither`). The `unfulfilled` filter ORs statuses that don't follow the summary with those that do and match neither refinement.
- `statusIn()` with an empty list matches nothing.
