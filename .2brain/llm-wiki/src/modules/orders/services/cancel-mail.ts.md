---
source: src/modules/orders/services/cancel-mail.ts
generated_at: 2026-12-14T13:24:36.321855+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/cancel-mail.ts

## Purpose
Sends the buyer an email explaining an order cancellation. It is meant to be called from the `order.canceled` event listener. The event's `cause` selects which mail to send through `CANCEL_CAUSES[cause].mail`, so every cancel path produces the same explanation. The module doc also says a crash between the commit and the send still results in the mail being sent.

## Key elements
- `mailOrderCanceled(payload)` is the only export. It takes the `order.canceled` event payload (`orderId`, `refund`, `cause`) and returns `Promise<void>`.
  - If the cause's mail kind is `'none'`, it resolves immediately and sends nothing.
  - If the kind is `'reservation-expiry'`, it sends the "hold expired" email, built with `holdExpiredEmail(locale, order)`. It skips orders paid by `bank_transfer`.
  - For any other kind, it sends the standard cancellation email, built with `orderCanceledEmail(locale, name, order, order.orderNumber, refund)`. The refund is included because the buyer can't see for themselves what happened to their money.
  - Both emails go out via `enqueueEmail({ to: order.email, subject }, template, data)`, fire-and-forget (`void`).

## Relationships
- `src/modules/orders/services/cancel.ts`: provides `CANCEL_CAUSES`, which maps each cause to its mail kind.
- `src/modules/orders/services/notify.ts`: `mailBuyerOfOrder(orderId, cb)` loads the order and supplies the callback with `order`, `locale` and `name`.
- `src/modules/orders/emails.ts`: provides the `holdExpiredEmail` and `orderCanceledEmail` builders. Each returns `subject`, `template` and `data`.
- `src/infrastructure/adapters/mailer.ts`: provides `enqueueEmail`, which queues the message.
- `src/kernel/events.ts`: provides the `DomainEventMap['order.canceled']` payload type.
- `src/infrastructure/config/fields.ts` and `src/modules/orders/services/index.ts` are graph neighbors. This file doesn't import them, so no interaction is visible here.

## Notes
- Bank-transfer reservation expiry is deliberately not mailed here. `payments` owns the transfer deadline and sends its own expiry mail.
- Causes with their own acknowledgement, or with nobody to tell, use the `'none'` kind and send nothing.
- `enqueueEmail` is called with `void` and the floating-promise lint rule is disabled. The inline comments say it never rejects because it logs its own failure.
