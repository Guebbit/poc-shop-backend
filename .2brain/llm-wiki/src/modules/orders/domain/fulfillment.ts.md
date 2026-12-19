---
source: src/modules/orders/domain/fulfillment.ts
source_sha256: 7828b1a313bc6383f313ef997c2e601701f28baa549ff0f1aa76e1b2bd72b49b
context_sha256: 99d7fdfd8726154d989d9093f05ab208f9f24ad088cd623c11c0bb644c1ee092
generated_at: 2026-12-19T11:40:56.298258+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/fulfillment.ts

## Purpose
Defines the fulfillment summary an order carries and the pure logic that reads it. `orders` cannot import `delivery`, so `delivery` reports where the goods stand as one small record. That record is written only through `orderService.recordFulfillmentProgress`. Everything `orders` asks about the goods reads it. The file does no I/O.

## Key elements
- **`FulfillmentSummary`**: the record, with these fields:
  - `shipped`
  - `remaining`
  - `onHold`
  - `awaitingStock`
  - `undelivered`
  - optional `lastDeliveredAt`
- **`NO_FULFILLMENT`**: frozen default summary, used for orders with no fulfillment orders yet. All counts are 0 and `shipped` is false.
- **`shipsAwaitedStock(to, summary)`**: true when moving to `shipped` or `delivered` while `awaitingStock > 0`. It is a consistency guard, not a policy, because the stock ledger never counted those units out.
- **`SettlementMove`**: `'ship' | 'deliver' | 'complete' | 'undeliverable'`.
- **`settlementFor(status, summary)`**: returns the status move the summary makes due, or `undefined`:
  - It returns nothing while units remain or nothing has shipped.
  - A shipment still out gives `ship` from `processing`.
  - From `processing`, all shipments arrived gives `complete`.
  - From `processing`, nothing out and nothing ever arrived gives `undeliverable` (cancel with cause `lost`).
  - From `shipped`, all shipments arrived gives `deliver`.
- **`fulfillmentStatusOf(status, summary)`**: derives the `OrderFulfillmentStatus` shown beside the order status. First match wins:
  1. If the status's trait has `followsSummary` false, return the trait's value.
  2. If something shipped and units remain, return `partially_fulfilled`.
  3. If nothing shipped and every remaining unit is held, return `on_hold`.
  4. Otherwise return the trait's value.
- **`FulfillmentFilter`**: a Mongo filter as plain data (`Readonly<Record<string, unknown>>`), so the domain imports no driver.
- **`fulfillmentStatusFilter(wanted)`**: builds the query behind `GET /orders?fulfillmentStatus=`. It is derived from the same trait table as `fulfillmentStatusOf`, so the filter and the serialized value cannot disagree. `awaiting_shipment` is an aggregate: no row carries it, and it groups every status that `isAwaitingGoods` names.

## Relationships
- **`./lifecycle`**: supplies `isAwaitingGoods`, used for the `awaiting_shipment` filter.
- **`./status-traits`**: supplies `ORDER_STATUS_TRAITS` (the `fulfillment` `value` and `followsSummary` entries) and `statusesWhere`. Both the status derivation and the filter are built on these.
- **`@types`**: supplies `OrderStatus`, `OrderFulfillmentStatus` and `OrderFulfillmentFilter`.
- **Consumers**: the neighbors under `services/` (`fulfillment`, `override`, `status`, `read`, and others), `model.ts`, `repository.ts`, and `src/modules/orders/domain/index.ts`. The file's own comments say `shipsAwaitedStock` serves the override door and menu, `settlementFor` follows summary writes, and the filter feeds the listing query. I can't confirm from this file which neighbor calls which function.
- **Tests**: `src/modules/orders/tests/integration/fulfillment-filter.test.ts` and `src/modules/orders/tests/integration/service-status.test.ts`.

## Notes
- `fulfillmentStatusFilter` mirrors the rows of `fulfillmentStatusOf`. A change to one needs the same change in the other. `PARTIALLY_SHIPPED` is row 2 and `EVERY_UNIT_HELD` is row 3.
- The `EVERY_UNIT_HELD` filter uses `$expr` to compare `fulfillment.remaining` with `fulfillment.onHold`, and treats a missing `shipped` as not shipped (`$ne: true`).
- `statusIn` with an empty list matches no orders.
- The summary is recomputed inside the same transaction as the write that changed the fulfillment orders, so a stale read cannot overwrite a newer one.
- A digital fulfillment counts as a shipment born delivered, so `lastDeliveredAt` covers it.
- Behavior is documented further in `docs/modules/orders.md#the-fulfilment-summary`.
