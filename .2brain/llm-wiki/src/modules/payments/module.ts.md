---
source: src/modules/payments/module.ts
source_sha256: 6976f9be8b795deaa820c62614be827b5e56c753b7e92473e3feaa5bde5a9f52
context_sha256: d8ec4e9d02b4c4ae77f4d317bd89c05757bf6dbbd200aa5dff1c8708f4ec15a3
generated_at: 2026-12-14T13:39:46.333587+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/module.ts

## Purpose
Manifest entry for the `payments` module. It declares everything the app tier needs to mount and wire payments: routes, jobs, config, public webhook events, rate limits, personal-data hooks, domain-event subscriptions, locales and templates. Payments covers an order's money behind a provider port (`./providers`). The module depends on orders: a payment freezes an order's total, and a refunding `ORDER_CANCELED` opens the refund.

## Key elements
- **`publicEvents`** (local const): maps domain events to public webhook events through `toPublicEvent`.
  - `PAYMENT_SUCCEEDED` becomes `payment.succeeded` and `PAYMENT_FAILED` becomes `payment.failed`. Both carry `paymentId` and `orderId`.
  - `PAYMENT_REFUNDED` becomes `payment.refunded`. It adds `refundId`, `amount` and `currency`.
  - `PAYMENT_REFUND_FAILED` becomes `payment.refund_failed`. It adds `failureReason` and `final`.
  - `PAYMENT_REFUND_REVERSED` becomes `payment.refund_reversed`. It adds `failureReason`.
  - `PAYMENT_DISPUTE_OPENED` becomes `payment.dispute_opened` and `PAYMENT_DISPUTE_UPDATED` becomes `payment.dispute_updated`. Both pass the domain payload through unchanged (`{ ...payload }`).
- **Default export** (`satisfies AppModule`), with these fields:
  - `mounts`: `router` at `/payments`, and `orderRouter` at `/orders` (used for `POST /orders/{id}/payments`).
  - `languageNeutralReads`: `['/payments/methods']`.
  - `jobs`: `paymentsJobs`.
  - `rateLimits`: `paymentsRateLimits`.
  - `rawBodyPaths`: `['/webhook']`. The provider signs the exact bytes it sends, and the path is relative to the first mount's `basePath`.
  - `config`: `paymentsConfig.slice` and `paymentProviderProbe.slice`.
  - `personalData`: one `payments` section. `collect` calls `paymentService.findOwnPaymentsForExport`. `erase` calls `paymentService.detachUserId`, which detaches the user and doesn't delete. The payment survives the account, inside the same hard-delete transaction.
  - `subscribe`: registers the domain-event listeners described below.
  - `locales` and `templates`: the `locales` and `templates` directories next to the file.
  - `scenario`: `{ shop: ['payment.refunded'] }`. This names a refunded payment, reached by cancelling a card-paid order, so the admin refunded-payment screen has a row to open.

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` and `PublicEventTarget` types. The `publicEvents` map is read generically through the registry's `resolvePublicEvents`, according to the code comment.
- **`src/kernel/events.ts`**: supplies `onDomainEvent` and `DomainEventMap`, which type the payloads and register the listeners.
- **`src/modules/orders/index.ts`**: supplies `ORDER_CANCELED` and `ORDER_CREATED`, which this module subscribes to. Orders' `openapi.yaml` documents the `/orders/{id}/payments` route that `orderRouter` serves.
- **`./config` and `./events`**: `paymentsConfig` supplies the config slice, and `./events` supplies the payment event constants. This file imports `./events` directly, not through the module's own barrel.
- **Tests**: the cart integration tests (backorder, stock, preorder, merge and others) and the invoicing credit-note tests are graph neighbors. This file doesn't reference them.

## Notes
- Subscriptions in `subscribe`:
  - `ORDER_CANCELED` first calls `cancelOpenIntentForOrder`, which closes an unfinished card intent best-effort. If `refund` is set, it then calls `refundForOrder(orderId, { cause, informedAt }, eventId)`.
  - `ORDER_CREATED` calls `paymentService.openTransferPayment`, so a bank-transfer payment opens with the order.
  - `PAYMENT_SUCCEEDED` calls `mailPaymentReceived`, and `PAYMENT_REFUNDED` calls `mailRefundIssued`.
  - `PAYMENT_REFUND_FAILED` and `PAYMENT_REFUND_REVERSED` both call `mailRefundUndeliverable`.
- The refund is the durable half of a cancel. Its event is an outbox row, so a rejection makes the relay redeliver it. `meta.eventId` is the stable outbox row id, and the refund remembers it. A redelivery after staff voided the refund therefore can't pay again.
- The dispute events' domain payloads are already public: ids, closed codes and money, with no free text.
- Per the code comment, the provider selector is probed beside its registry (`paymentProviderProbe`) because the resolver imports the config.
