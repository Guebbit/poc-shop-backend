---
source: src/modules/delivery/services/notify.ts
generated_at: 2026-12-14T12:33:21.140129+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/notify.ts

## Purpose
Builds and enqueues the buyer-facing emails that the delivery module sends. Each email is triggered by a listener on its own domain event (`shipment.shipped`, `shipment.delivered`, `fulfillment_order.delayed`, etc.). Because the listeners cover every path that announces an event, a crash after the commit still sends the mail. A mail that fails never undoes the act that caused it.

## Key elements
- `mailShipped(payload)`: handles `shipment.shipped`. It loads the shipment and sends the "on its way" email with lines, tracking code and `remainingUnits`. It also logs an info line. It does nothing when `remainingUnits` is undefined, which is the case for digital fulfillments. Errors are logged and swallowed.
- `mailTrackingChanged(shipment, variant)`: sends the shipped email again with its own subject when a tracking code is `added` or `corrected`. It always passes `remainingUnits: 0`. Failures are logged as warnings.
- `mailDelivered(payload)`: handles `shipment.delivered`. It sends the arrival email. It includes `withdrawUntil` only when the order's status is `OrderStatus.delivered`. Errors are logged and swallowed.
- `mailLost(lost)`: handles `shipment.lost`. It sends a lost or damaged notice with the reason, the lines, the units still owed, an optional `expectedAt`, the staff message and the order URL. It is always sent, with no switch to turn it off. Errors are logged and swallowed.
- `mailDelayed(delayed)`: handles `fulfillment_order.delayed`. It sends the late-preorder notice with titles, `agreedAt`, an optional `expectedAt`, the reason and the order URL.
- `mailHoldNoticed(held)`: handles `fulfillment_order.hold_noticed`. It sends the hold notice, which carries the notice, the message and the order URL.
- `emailLines` (private): maps a shipment's lines to `{ title, quantity }`.

## Relationships
- **`src/modules/orders/index.ts`** (`@modules/orders`): every sender goes through `orderService.mailBuyerOfOrder(orderId, cb)`, which supplies the order, the locale and the buyer's name. `orderFrontendLink` builds the order URL for the lost, delayed and hold mails.
- **`src/modules/delivery/emails.ts`**: provides the template builders (`shipmentShippedEmail`, `shipmentDeliveredEmail`, `shipmentLostEmail`, `fulfillmentDelayedEmail`, `holdNoticeEmail`) and the `TrackingVariant` type.
- **`src/modules/delivery/repository.ts`**: `shipmentRepository.findById` loads the shipment for `mailShipped`, `mailDelivered` and `mailLost`.
- **`src/modules/delivery/events.ts`, `src/kernel/events.ts`**: supply the payload types (`DomainEventMap[...]`, `FulfillmentOrderDelayed`, `FulfillmentOrderHoldNoticed`).
- **`src/modules/delivery/model.ts`**: supplies `ShipmentDocument`.
- **`src/infrastructure/adapters/mailer.ts`**: `enqueueEmail` queues each message.
- **`src/infrastructure/adapters/logger.ts`**: logs failures and the shipped line.
- The unit tests `fulfillment.test.ts` and `lost.test.ts` are among its graph neighbors. Their contents are not visible here.

## Notes
- `enqueueEmail` is called with `void`. The code comments say it never rejects, because it logs its own failure.
- `mailDelayed` and `mailHoldNoticed` have no `.catch` of their own. `mailShipped`, `mailDelivered`, `mailLost` and `mailTrackingChanged` do.
- `mailDelivered` reads the order's `withdrawUntil` fresh. The listener runs after the act's transaction has written it.
- The error-logging blocks in `mailShipped`, `mailDelivered` and `mailLost` are wrapped in Stryker mutation-testing disable comments.
