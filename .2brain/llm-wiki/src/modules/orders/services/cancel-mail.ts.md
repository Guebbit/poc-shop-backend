---
source: src/modules/orders/services/cancel-mail.ts
generated_at: 2026-12-15T06:21:24.798075+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/cancel-mail.ts

## Purpose
Sends the buyer the email that explains why their order was canceled. It runs from the `order.canceled` event listener. The cancel cause on the event selects the mail through `CANCEL_CAUSES[cause].mail`, so every path that cancels an order gets the same explanation. The mail is sent from the event listener rather than inline. A crash between the commit and the send therefore still results in the mail going out.

## Key elements
- `mailOrderCanceled(payload)`: the only export. It takes the `order.canceled` payload (`orderId`, `refund`, `cause`) and returns `Promise<void>`. It looks up the mail kind for the cause and branches on it:
  - `'none'`: sends nothing and resolves immediately. This covers causes that have their own acknowledgement or nobody to tell.
  - `'reservation-expiry'`: sends the "hold expired" mail (`holdExpiredEmail`). It skips orders whose `paymentMethod` is `bank_transfer`.
  - Any other kind: sends the standard canceled mail (`orderCanceledEmail`). It includes the order number and the `refund` information.

## Relationships
- `./cancel`: provides `CANCEL_CAUSES`, which maps each cause to its mail kind.
- `./notify`: provides `mailBuyerOfOrder(orderId, callback)`. It supplies the callback with `order`, `locale` and `name`.
- `../emails`: provides the builders `holdExpiredEmail` and `orderCanceledEmail`. Each returns `subject`, `template` and `data`.
- `@infrastructure/adapters/mailer`: provides `enqueueEmail`, which queues the built mail for sending.
- `@kernel/events`: provides the `DomainEventMap['order.canceled']` type for the payload.

## Notes
- Expiry of a bank transfer is deliberately not mailed here. `payments` owns the transfer's deadline and mails its expiry.
- `enqueueEmail` is called with `void` and an ESLint disable for floating promises. The comments say it never rejects because it logs its own failure.
- The standard canceled mail exists to tell the buyer what became of their money, which they cannot see for themselves.
