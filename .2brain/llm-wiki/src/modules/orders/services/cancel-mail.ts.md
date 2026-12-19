---
source: src/modules/orders/services/cancel-mail.ts
generated_at: 2026-12-19T11:44:31.916881+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/cancel-mail.ts

## Purpose
Sends the buyer an explanatory email after an order is canceled. It is meant to be called from the `order.canceled` event listener. The event's `cause` decides which mail is sent (via `CANCEL_CAUSES[cause].mail`), so every path that cancels an order gets the same explanation. Because it runs from the event listener, the mail is still sent if a crash happens between the commit and the send.

## Key elements
- `mailOrderCanceled({ orderId, refund, cause })` is the only export. It takes the `order.canceled` payload and returns `Promise<void>`. It looks up the mail kind for the cause and branches on it:
  - `'none'`: resolves immediately and sends nothing.
  - `'reservation-expiry'`: sends the hold-expired email (`holdExpiredEmail`), unless the order's `paymentMethod` is `'bank_transfer'`. In that case nothing is sent.
  - Any other kind: sends the order-canceled email (`orderCanceledEmail`), which includes the order number and the `refund` outcome.
- Both emails are queued with `enqueueEmail`, addressed to `order.email`, using the subject, template and data from the email builder. The call is fire-and-forget (`void`), and the code comments say `enqueueEmail` never rejects because it logs its own failures.

## Relationships
- `src/modules/orders/services/cancel.ts`: provides `CANCEL_CAUSES`, which maps each cause to its mail kind.
- `src/modules/orders/services/notify.ts`: provides `mailBuyerOfOrder(orderId, callback)`. It supplies the callback with `order`, `locale` and `name`.
- `src/modules/orders/emails.ts`: provides the `holdExpiredEmail` and `orderCanceledEmail` builders.
- `src/infrastructure/adapters/mailer.ts`: provides `enqueueEmail`.
- `src/kernel/events.ts`: provides the `DomainEventMap['order.canceled']` payload type.
- `src/infrastructure/config/fields.ts` and `src/modules/orders/services/index.ts` are graph neighbors, but this file does not show how they are used.

## Notes
- Bank-transfer expiry is deliberately not mailed here. The `payments` module owns the transfer deadline and sends that expiry mail itself.
- The cancel email says what happened to the buyer's money (`refund`), since the buyer cannot see that themselves.
- The `no-floating-promises` ESLint rule is disabled on the two `enqueueEmail` calls because the promise is intentionally not awaited.
