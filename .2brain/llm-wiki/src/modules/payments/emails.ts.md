---
source: src/modules/payments/emails.ts
source_sha256: b9150fb5bb096ae1555d199d0ccee2b940916ee5d0b3f7fc90ef719c33b417e3
context_sha256: 2915fc6cd81047e836a40150decaf5d7db7fcc5119b823e4006111ee9ffddb5f
generated_at: 2026-12-14T13:39:09.102895+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/emails.ts

## Purpose
Builds the content of the five transactional emails the payments module sends. Each builder resolves the copy into finished, localized strings. The locale is an argument and the output is final text, so the queued mail template only interpolates. This follows the same rule as `@modules/account/emails`. Each builder returns an `EmailContent` (`template`, `subject`, `data`).

## Key elements
- `paymentReceivedEmail(locale, name, order, orderId)` uses template `payments.payment-received`. It is sent once `settlePayment` commits stock. It lists the order lines (title, quantity, price), the total and a link to the order page.
- `refundIssuedEmail(locale, name, orderRef, refund, full)` uses template `payments.refund-issued`. It covers refunds outside a return, such as one that follows a cancel or an operator's goodwill refund. It is sent when the refund settles. The detail text depends on `full`, which picks `detail-full` or `detail-partial`.
- `refundUndeliverableEmail(locale, name, orderRef, refund, shopEmail, orderId)` uses template `payments.refund-undeliverable`. It is sent when a refund can't reach the buyer's card. It gives no reason, asks how the buyer wants the money, shows the shop email as text, and links to the order.
- `TransferInstructions` is an interface with `beneficiary`, `iban` (grouped in blocks of four), optional `bic`, and `reference` (the RF creditor reference used to match the payment).
- `transferInstructionsEmail(locale, name, order, instructions, payBy, orderId)` uses template `payments.transfer-instructions`. It is sent when a bank-transfer payment opens. It shows the transfer details, the deadline, the total and an order link.
- `transferExpiredEmail(locale, order)` uses template `payments.transfer-expired`. It is sent when the sweep cancels a `bank_transfer` order whose deadline passed with no money received. It has no name, so the greeting is generic, and it includes the total but no link.

## Relationships
- `src/infrastructure/adapters/mailer.ts` supplies the `EmailContent` type. The `payments.*` templates queued behind these builders do the final rendering, and `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts` is related.
- `src/infrastructure/i18n/index.ts` supplies `translator(locale)`, which resolves all the copy.
- `src/domain-primitives/money.ts` supplies `formatMoney`, which formats amounts per locale and currency.
- `src/modules/orders/index.ts` supplies `OrderLines`, `orderTotal` (used for totals) and `orderFrontendLink` (used for order links).
- `src/modules/shop/index.ts` supplies `shopTimezone()`, which sets the zone for the transfer deadline.
- `src/modules/payments/services/notify.ts` is the likely caller that queues these mails, and `src/modules/payments/tests/unit/emails.test.ts` covers them. The file itself shows neither interaction.

## Notes
- `payBy` is formatted with `Intl.DateTimeFormat` in the recipient's locale, in the shop's timezone. The short zone name (e.g. "CEST") is shown so a buyer abroad doesn't read it as local time. The fields are spelled out individually because `dateStyle`/`timeStyle` can't be combined with `timeZoneName`.
- `bic` is passed through as `undefined` when absent, not as a conditional spread. The template's `typeof bic !== "undefined"` guard depends on this.
- A return's refund is announced by `returns`' own closing notice, so it never goes through `refundIssuedEmail`.
- `refundUndeliverableEmail` asks the buyer how they want the refund and never decides for them. The law lets the shop change the means only with the buyer's express agreement.
