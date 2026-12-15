---
source: src/modules/orders/services/override.ts
source_sha256: 453903221850fd4aa08d323a82ccc7b92e8f7802416341c3895211ea4dd68207
context_sha256: 7bd8b0eae39eda1c18e35d322f0bba92e2ae38a7d06f9a88708e219f469e3d64
generated_at: 2026-12-14T13:26:05.050974+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/override.ts

## Purpose
Implements the admin "override status" operation (`POST /orders/{id}/override-status`). It moves an order to a new status without sending the shipped email and without creating a carrier record. The status write, timeline entry, stock movement and events all happen in one transaction. It announces `order.status_overridden` so the `delivery` module can bring its own records in step. `orders` never touches shipments itself.

## Key elements
- **`overrideStatus(orderId, to, reason, context)`** (exported). Loads the order with `orderRepository.findByIdScoped` and returns one of:
  - 404 if the order is missing.
  - 409 `ORDER_OVERRIDE_NOT_ALLOWED` if `canOverrideTo(order.status, to, isDigitalOnlyOrder(order.items))` fails.
  - 409 `ORDER_OVERRIDE_AWAITING_STOCK` if `shipsAwaitedStock(to, order.fulfillment)` is true.
  - Otherwise it calls `applyOverride` and returns `generateSuccess(updated)`. If the order moved since the read, it returns the same 409 as an illegal target.
- **`applyOverride(order, to, reason, context)`** (internal). Performs the write:
  - Rejects with an `Error` if `context.caller.id` is missing. This is an invariant violation, not a lost race.
  - Computes a delivery clock via `deliveryClockFor(order, at, withdrawalPeriodDays())` only when `to` is `delivered`.
  - Calls `orderRepository.applyStatusOverride(orderId, observedFrom, to, clock, session)`, wrapped in `withTimeline` to add a `status_overridden` timeline row (actor, reason as text, `{mode:'status', from, to}`).
  - Emits `statusChangedEvent` and `statusOverriddenEvent`.
  - Records an `ORDER_STATUS_OVERRIDDEN` audit entry on success.
  - Returns `null` if the order moved since the read.
- **`notAllowed(from, to)`** (internal). Builds the 409 reject with `{from, to}` details and the i18n message `orders.override.not-allowed`.

## Relationships
- **`../repository`**: `findByIdScoped` for the read and `applyStatusOverride` for the conditional write.
- **`./timeline`** (`withTimeline`): adds the history row inside the same transaction.
- **`./ship-stock`** (`announceMoveShippingStock`): used for every target except `processing`. It moves unshipped stock out with the status change.
- **`@kernel/outbox`** (`announceInTransaction`): used when `to` is `processing`, so the events commit with the write and no stock moves.
- **`./announce`**: supplies `statusChangedEvent` and `statusOverriddenEvent`.
- **`../domain`**: supplies the rules `canOverrideTo`, `isDigitalOnlyOrder`, `shipsAwaitedStock` and `deliveryClockFor`.
- **`../config`**: supplies `withdrawalPeriodDays`.
- **`../audit`** and **`@infrastructure/observability/audit`**: the action constant and `recordAudit`.
- **`@infrastructure/http/response`**: `generateSuccess` and `generateReject`.
- **`@infrastructure/i18n`**: `t` for messages.
- **`../model`**: `OrderDocument` type.

## Notes
- The conditional write only lands if the order is still at the status the caller observed. A lost race therefore returns 409, not 404.
- The route is expected to enforce `requirePermission('override', 'Order')` and the schema layer to reject an empty `reason`. This file assumes both have already happened.
- Overriding to `delivered` uses the override time as the delivery timestamp. For digital orders, `deliveryClockFor` counts from payment. This is described in the code comments, and the clock logic itself lives in the domain layer.
- Webhooks still fire for overrides, because `statusChangedEvent` is announced alongside the override event.
- Design background is in `docs/modules/orders-status-and-timeline.md#placement-and-permission`.
