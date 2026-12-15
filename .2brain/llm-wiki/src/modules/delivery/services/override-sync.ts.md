---
source: src/modules/delivery/services/override-sync.ts
source_sha256: a58289a952b1899ffe9aa2fd27857e47e5198bdc2e1a60831721a0fcff770de5
context_sha256: 6ca9bf4e8ba3f83b0cfb93272a661ae671662d02a4fddd0f75057498cbffa1b5
generated_at: 2026-12-14T12:33:33.300674+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/override-sync.ts

## Purpose
Keeps fulfillment records in step with an admin status override of an order. The `orders` module announces `order.status_overridden` when an admin moves the status by hand, and this file is the delivery side's listener. When the order is overridden to `shipped`, it ships every remainder. When it is overridden to `delivered`, it also delivers them. All records are stamped with the override's own instant, the same one `withdrawUntil` was counted from.

## Key elements
- **`syncWithOverride(orderId, to, at)`** (exported): the entry point.
  - It returns immediately unless `to` is `shipped` or `delivered`.
  - Otherwise it runs inside `runActOrThrow`, in one transaction. It loads the order's fulfillment orders and ships each remainder in turn. For `delivered`, it then delivers the outstanding shipments. Finally it calls `reportProgress(orderId, session)`.
  - It throws `ActRefusal` if a fulfillment order can't ship its remainder. The outbox then retries, and a dead event alerts staff.
- **`shipRemainder`** (internal): does nothing if `remainingOf(lines) === 0`. Otherwise it calls `cutShipment` with `remainderLines(lines)`, `forced: true`, `takeStock: false`, `at`, and `delivered: to === OrderStatus.delivered`.
- **`deliverOutstanding`** (internal): finds the order's shipments and marks each one whose status is `'shipped'` as delivered, using the override's instant.

## Relationships
- `domain` (`fulfillment.ts`, `index.ts`): provides `remainingOf` and `remainderLines`, which decide whether and what to ship.
- `repository.ts`: provides `fulfillmentOrderRepository` (to load the order's fulfillment orders) and `shipmentRepository` (to find the order's shipments and mark them delivered).
- `model.ts`: provides the `FulfillmentOrderDocument` type.
- `act.ts`: `runActOrThrow` supplies the transaction session and the refusal behavior.
- `cut.ts`: `cutShipment` creates the forced shipments.
- `progress.ts`: `reportProgress` rewrites the order's progress summary.
- `src/types/index.ts`: provides `OrderStatus`.

## Notes
- The shipments are forced and take no stock, because the override already shipped what was left of the hold. They fire no email and no webhook, which keeps the override's promise of "no parcel, no email".
- It is idempotent. A redelivered event finds nothing remaining and nothing out, and rewrites the same summary.
- Operations run one after another with `await`, because a transaction session does not take parallel operations.
- See `docs/modules/delivery.md#the-status-override`.
