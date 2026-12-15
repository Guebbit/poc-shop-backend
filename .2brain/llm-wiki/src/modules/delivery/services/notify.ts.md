---
source: src/modules/delivery/services/notify.ts
source_sha256: 4ed169987aef5cc280a304922275ce18e08a9cd17542884f5aab4d35ff2d4b6b
context_sha256: 14d33454f97243bb3126464951e387864d54eb64f3f53a06ae484a103e125a17
generated_at: 2026-12-15T06:13:31.012344+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/notify.ts

## Purpose
Holds the buyer-facing emails for the delivery module. Each email is sent by a listener on its own domain event. Because the listeners react to events, every path that announces an event (staff action, the status override's follow-up, the daily sweep) sends the mail. A mail still goes out if the process crashes after the commit. A failed mail never undoes the act that caused it.

## Key elements
- `mailShipped(payload)`: handles `shipment.shipped`. It loads the shipment and sends the "on its way" email with lines, tracking code and `remainingUnits`. It also logs an info line. If `remainingUnits` is `undefined` (a digital fulfillment), it sends nothing.
- `mailTrackingChanged(shipment, variant)`: sends the shipped email again with its own subject when the tracking code changes. `variant` is a `TrackingVariant`: `added` for a first code, `corrected` for a replacement that apologises. It is best effort: it logs a warning on failure and passes `remainingUnits: 0`.
- `mailDelivered(payload)`: handles `shipment.delivered`. It sends the arrival email. It includes `withdrawUntil` only when the order's status is `OrderStatus.delivered`.
- `mailLost(lost)`: handles `shipment.lost`. It sends a fixed text per reason, with the lines, the units owed, an optional `expectedAt`, staff's message and an order URL. It is always sent, with no switch.
- `mailDelayed(delayed)`: handles `fulfillment_order.delayed`. It tells the buyer a preorder is late or has no stock. It asks the buyer for nothing and includes an order link.
- `mailHoldNoticed(held)`: handles `fulfillment_order.hold_noticed`. It tells the buyer about an address to check or a staff message.
- `emailLines` (private): maps a shipment's lines to `{ title, quantity }`.

## Relationships
- `../emails` (`src/modules/delivery/emails.ts`): supplies the template builders (`shipmentShippedEmail`, `shipmentDeliveredEmail`, `shipmentLostEmail`, `fulfillmentDelayedEmail`, `holdNoticeEmail`) and the `TrackingVariant` type.
- `@modules/orders` (`src/modules/orders/index.ts`): provides `orderService`, whose `mailBuyerOfOrder` resolves the order, the buyer's locale and name for every mail, and `orderFrontendLink`, which builds the order page link.
- `@infrastructure/adapters/mailer`: `enqueueEmail` queues each message.
- `@infrastructure/adapters/logger`: logs failures and the shipped info line.
- `../repository` (`src/modules/delivery/repository.ts`): `shipmentRepository` is used to load the shipment for the shipped, delivered and lost mails.
- `@kernel/events` (`DomainEventMap`) and `../events` (`FulfillmentOrderDelayed`, `FulfillmentOrderHoldNoticed`): provide the payload types.
- `../model` (`ShipmentDocument`): the shipment type.
- The delivery `tests/unit` files `fulfillment.test.ts` and `lost.test.ts` are graph neighbors, so they likely cover these mails. The file content doesn't show what they assert.
- `src/modules/delivery/services/index.ts`, `src/modules/delivery/services/tracking.ts` and `src/modules/orders/services/index.ts` are graph neighbors. Their interaction isn't visible here, though `mailTrackingChanged` suits a tracking-code update.

## Notes
- Every mail is enqueued with `void enqueueEmail(...)`. An ESLint comment says `enqueueEmail` never rejects because it logs its own failure.
- Error handling differs by function. `mailShipped`, `mailDelivered` and `mailLost` catch failures and log them at `error`. `mailTrackingChanged` logs at `warn`. `mailDelayed` and `mailHoldNoticed` have no `.catch` of their own, so they rely on `mailBuyerOfOrder` to log and swallow failures, as the module doc says it does.
- If the shipment can't be found, `mailShipped`, `mailDelivered` and `mailLost` do nothing.
- `mailDelivered` reads the order's `withdrawUntil` fresh. The listener runs after the act's transaction has written it.
- `Stryker disable` comments exclude some logging from mutation testing.
