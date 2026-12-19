---
source: src/modules/payments/module.ts
source_sha256: 6976f9be8b795deaa820c62614be827b5e56c753b7e92473e3feaa5bde5a9f52
context_sha256: 5b978c531fcc55bc3961bbd4a6480110c0e44f0bfabaea64191d5496ca36c1aa
generated_at: 2026-12-19T11:54:27.840078+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/module.ts

## Purpose
Manifest entry for the `payments` module. It registers everything the kernel needs to wire payments in: routes, jobs, public webhook events, rate limits, config, personal-data hooks, domain-event subscriptions, locales and templates. Payments covers an order's money behind a provider port (`./providers`). It depends on orders, and the payment survives account erasure just as the order does.

## Key elements
- **`publicEvents`** maps domain events to public webhook events through `toPublicEvent`:
  - `PAYMENT_SUCCEEDED` → `payment.succeeded` and `PAYMENT_FAILED` → `payment.failed`. Both carry `paymentId` and `orderId`.
  - `PAYMENT_REFUNDED` → `payment.refunded`. It adds `refundId`, `amount` and `currency`.
  - `PAYMENT_REFUND_FAILED` → `payment.refund_failed`. It adds `failureReason` and `final`.
  - `PAYMENT_REFUND_REVERSED` → `payment.refund_reversed`. It adds `failureReason`.
  - `PAYMENT_DISPUTE_OPENED` → `payment.dispute_opened` and `PAYMENT_DISPUTE_UPDATED` → `payment.dispute_updated`. Both pass the domain payload through unchanged.
- **Default export** is the module manifest, declared `satisfies AppModule`:
  - `mounts`: `router` at `/payments`, and `orderRouter` at `/orders` for `POST /orders/{id}/payments`.
  - `languageNeutralReads`: `/payments/methods`.
  - `jobs`: `paymentsJobs`.
  - `rateLimits`: `paymentsRateLimits`.
  - `rawBodyPaths`: `['/webhook']`. The provider signs the exact bytes it sends, and the path is relative to the first mount's `basePath`.
  - `config`: `paymentsConfig.slice` and `paymentProviderProbe.slice`.
  - `personalData`: a `payments` section. `collect` calls `findOwnPaymentsForExport`. `erase` calls `detachUserId`, which detaches the user and never deletes the payment, inside the hard-delete transaction.
  - `subscribe`: the event listeners listed under Relationships.
  - `locales` and `templates`: directories next to the file.
  - `scenario`: `{ shop: ['payment.refunded'] }`, so the admin's refunded-payment screen has a row to open. The id behind that row is the order's.

## Relationships
- **`@kernel/registry`** supplies the `AppModule` and `PublicEventTarget` types. Its `resolvePublicEvents` is how `publicEvents` gets subscribed to generically, rather than by importing the payment event constants by name.
- **`@kernel/events`** supplies `onDomainEvent` and `DomainEventMap`.
- **`@modules/orders`** supplies `ORDER_CANCELED` and `ORDER_CREATED`.
  - On `ORDER_CANCELED`, the module calls `cancelOpenIntentForOrder` and then, if `refund` is set, `refundForOrder`.
  - On `ORDER_CREATED`, it opens the bank-transfer payment through the payment service.
- **`./config`** supplies `paymentsConfig`, which holds the webhook secret and bank-transfer values.
- **Local siblings** wired in here: `./routes`, `./order-routes`, `./services` (including `./services/intent` and `./services/refunds`), `./rate-limits`, `./events`, `./providers`, `./jobs`.
- **Mail listeners** are wired on `PAYMENT_SUCCEEDED` (`mailPaymentReceived`), `PAYMENT_REFUNDED` (`mailRefundIssued`) and, for both `PAYMENT_REFUND_FAILED` and `PAYMENT_REFUND_REVERSED`, `mailRefundUndeliverable`.
- **Cart and invoicing integration tests** appear as graph neighbors. This file doesn't reference them.
- **`alerts.yaml`** sits beside this file. The file doesn't reference it.

## Notes
- The `ORDER_CANCELED` handler returns a promise, so a rejection makes the outbox relay redeliver the event.
  - Closing the open card intent is best-effort and never rethrown.
  - The refund is the durable half. It is keyed on `meta.eventId`, the outbox row id, which is stable across redeliveries. A redelivery after staff voided the refund therefore cannot pay again.
- A bank-transfer order is owed money from the moment it is placed, so its payment opens on `ORDER_CREATED`.
- `refund_failed` and `refund_reversed` share one mail. The listener reads the record, so a refusal that isn't the card's mails nobody.
- Event constants are imported straight from `./events`, never through this module's own barrel (CLAUDE.md, "Module barrels").
- The provider selector is probed beside its registry (`paymentProviderProbe`), because the resolver imports the config.
