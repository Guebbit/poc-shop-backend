---
source: src/modules/payments/tests/factories.ts
source_sha256: 95d87d42968f721c107e6c5553709c4dc327640976ad5acdab7468e85a3803d1
context_sha256: 63246b1b6337f1716b94f6ae38414b541ed2437e197851887125b5f66440f950
generated_at: 2026-12-19T11:59:42.096202+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/factories.ts

## Purpose
Test helpers for the payments module. They build common payment scenarios: an order paid by card, a bank-transfer order as checkout leaves it, refunds, over-refunds, chargebacks and provider lookups. Where possible they go through the module's own service entry points. Some helpers write directly to the payment row to reach states the services don't produce.

## Key elements
- `refundForOrder` is re-exported from `../services/refunds`. It is the `order.canceled` listener's refund and is not on `paymentService`.
- `allAttention()` fetches every `PaymentAttentionKind` through `paymentService.listAttention` (page size 100) and merges the items oldest first by `since`.
- `refundForReturn(orderId, input, context)` runs `openReturnRefund` inside `withTransaction`, with the currency defaulting to EUR. After the commit it calls `sendOpenedRefund`. It returns `'settled'`, `'open'`, or `null` when nothing was owed.
- `transferOrder(options?)` and `TransferOrderOptions` create a user (unless one is given), a product (default price `20.00`) and a pending `bank_transfer` order. The order's `payBy` is `holdHours` ahead, 168 by default. The helper then calls `paymentService.openTransferPayment`. It returns `{ order, payment, reference }`, where `reference` comes from `buildReference`. It throws if the payment did not open.
- `payByCard(order, user)` calls `createIntent`, then `confirmPayment` with `pm_card_visa`, as the customer. It throws `'intent refused'` if the intent fails.
- `refundOrderPayment(orderId, authContext, context, body?)` looks up the payment by order id and calls `paymentService.refundPayment`. If there is no payment it passes the order id instead.
- `refundPastPaid(orderId, excess = '5.00')` writes a settled refund for the full amount plus an `excess` refund (reason `external`). It sets `amountRefunded` to the sum and returns the payment id.
- `openRefundOn(orderId, amount)` writes a `pending` refund (reason `goodwill`) and sets `amountRefunded` to `amount`.
- `loseChargeback(orderId, amount)` pushes a `chargeback` dispute with status `lost` and `fundsWithdrawn: true`.
- `providerRefOf(orderId)` returns the payment's `providerRef`. It throws if there is none.
- `storedRefundStamps(orderId)` returns each refund's `reason`, `returnId`, `dueBy` and `dueRule`. It returns an empty list if there is no payment.

## Relationships
- **Payments module internals:**
  - `../services` (`src/modules/payments/services/index.ts`) provides `paymentService`.
  - `../services/refunds` provides `refundForOrder`.
  - `../repository` provides the payment repository, used to look up payments by order id.
  - `../model` provides `paymentModel`, used for direct `updateOne` writes, and `PaymentDocument`.
  - `../domain` provides `buildReference`.
- **Orders:** uses `createOrder` and `toOrderItem` from `orders/tests/factories`, and the `OrderDocument` type from the orders module.
- **Infrastructure and primitives:**
  - `withTransaction` comes from `infrastructure/runtime/database`.
  - `HOUR_MS` comes from `domain-primitives/time`.
  - `addMoney`, `toDecimalString` and `toMinorUnits` come from `domain-primitives/money`.
- **Consumers:** the neighbor tests (the account shop contract test and the invoicing credit-note integration tests) are likely users of these helpers. The file itself does not show this.

## Notes
- Money arithmetic for `refundPastPaid` goes through minor units in the payment's currency.
- `payByCard` settles only the payment. The doc comment says event delivery happens after the response, so a test that moves the order on must settle the outbox itself.
- The direct-write helpers (`refundPastPaid`, `openRefundOn`, `loseChargeback`) bypass the services and the provider, so they don't exercise service validation or provider calls.
- All order-addressed helpers except `transferOrder` and `payByCard` throw or fail if the order has no payment. `refundOrderPayment` does not throw itself but passes the order id to `refundPayment`, which per its doc returns a refusal.
