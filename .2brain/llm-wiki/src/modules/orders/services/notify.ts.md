---
source: src/modules/orders/services/notify.ts
source_sha256: c78be76a44539490b2c9b26a6cf0adfd0ca64bd892b1aa13b98fa1be1303621c
context_sha256: 8a961a872e68851dd69f654e801e5e52ee512a1f789d650b9373d2576fda6fa8
generated_at: 2026-12-14T13:25:55.389496+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/notify.ts

## Purpose
Sends the "order placed" confirmation email to the buyer. It runs from the `order.created` event listener, so the admin create path and the storefront checkout both send the same mail from one place, and a crash after the commit still sends it. The mail carries no invoice, because an order is only invoiced once it is paid, and this mail goes out at creation time. The file also holds the shared buyer-mail policy that other customer mails reuse.

## Key elements
- **`mailBuyer(order, build)`**
  - Looks up the buyer with `userService.getById` and calls `build(locale, name)`.
  - The locale falls back to `getDefaultLocale()`. The name falls back to `order.email`.
  - It returns early, sending nothing, if `order.email === ANONYMIZED_EMAIL`.
  - A failed lookup is logged, and the mail is still built with the fallback values.
  - It never rejects. Errors from `build` are caught and logged. The promise settles once `build` has run, so callers can sequence a next step after it.
- **`mailBuyerOfOrder(orderId, build)`**
  - The same policy for outbox-event listeners.
  - It loads the order with `getById` and then calls `mailBuyer`, passing `build` the order, locale and name.
  - A missing order is skipped.
  - It never rejects, so the relay does not redeliver the event.
- **`mailOrderPlaced({ orderId })`**
  - The `order.created` listener, typed with `DomainEventMap['order.created']`.
  - It builds the mail with `orderConfirmEmail(locale, name, order, orderId)`. It then fires `enqueueEmail({ to: order.email, subject }, template, data)` without awaiting it.

## Relationships
- **`../emails`**: provides `orderConfirmEmail`, which builds the subject, template and data.
- **`@infrastructure/adapters/mailer`**: provides `enqueueEmail`, which does the actual sending.
- **`@infrastructure/adapters/logger`**: used to log lookup and send failures.
- **`@infrastructure/i18n`**: provides `getDefaultLocale`.
- **`./read`**: provides `getById`, which loads the order.
- **`../domain` and `../domain/anonymization`**: provide `buyerIdOf` and `ANONYMIZED_EMAIL`.
- **`../model`**: provides the `OrderDocument` type.
- **`@kernel/events`**: provides the `DomainEventMap` type for the event payload.
- **`./cancel-mail`**: not imported here. The docs describe cancellation and shipment mails as callers of `mailBuyer`, and `cancel-mail` is a likely one, but that is not visible in this file.
- **`src/modules/orders/tests/unit/notify.test.ts`**: the unit tests for this file.

## Notes
- `mailBuyer`'s `build` callback is synchronous (`void`), and `mailBuyer` swallows its errors. Callers that are mid state-transition, such as cancellation and shipment, can therefore call it safely.
- The `bank_transfer` instructions mail is a second, separate mail that belongs to `payments`, not to this file.
- `enqueueEmail` is deliberately not awaited. The source notes that it never rejects and logs its own failures.
- The logging catch blocks are wrapped in `Stryker disable` comments, so mutation testing skips them.
- The source references `docs/modules/shop.md#customer-mail`.
