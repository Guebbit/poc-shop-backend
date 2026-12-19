---
source: src/modules/payments/tests/integration/refund-undeliverable.test.ts
source_sha256: 475b2bf0f29d362c6f07d7d98dcd81b0d8d0f1157c116f1e07532a91cef2108e
context_sha256: 5af7120f71c657ff746fbc1b4b35a344100cca2d5b1ba0e9f41d618315841d3a
generated_at: 2026-12-19T12:02:21.000426+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/refund-undeliverable.test.ts

## Purpose
Integration test (real Mongo, mocked mailer) for what happens when a refund can't reach the buyer's card. The buyer gets one reason-free "refund undeliverable" email asking how they want the money, and the order view exposes `owedAnotherWay` instead of "retried automatically". This holds for a final provider refusal, a settled refund the bank later sent back, and a return's refund. Refusals that say nothing about the buyer's card send no mail.

## Key elements
- `jest.mock('@infrastructure/adapters/mailer')`: replaces `enqueueEmail` with a mock. `mockEnqueueEmail` records the mail queued.
- `mailsOf(template)`: filters the mock's calls by template name.
- `settle()`: wraps `settleOutboxNudges` in `eventually`, so the outbox delivers everything written so far.
- `paidOrder()`: creates a user, a product (50.00, 10 on hand) and an order of 2 items. It reserves inventory, pays by card, settles the outbox, and looks up the payment's `providerRef`. It returns `{ user, orderId, providerRef, refuseWith }`, where `refuseWith(reason)` calls `setFakeRefundFailure` to make the fake provider refuse refunds.
- `refund(orderId, amount)`: operator refund as admin via `refundOrderPayment`.
- Test groups:
  - **Refused for good**: with `lost_or_stolen_card`:
    - Exactly one `payments.refund-undeliverable` mail. It has a recipient and a body containing "30.00".
    - The serialized mail data doesn't mention "lost" or "stolen".
    - The buyer view has `owedAnotherWay: true` and no `failureReason`.
  - **Transient then final**: a `provider_unavailable` failure sends no mail. After switching to `declined` and calling `retryOpenRefunds` twice, there is exactly one mail. The test sets `NODE_PAYMENT_REFUND_RETRY_MINUTES` to `'0'` through `withEnvironmentOverrides`.
  - **Return refund**: `refundForReturn` with a `declined` refusal sends one mail.
  - **Hand settle**: `settleRefundByHand` clears `owedAnotherWay` and sends `payments.refund-issued` instead.
  - **`describe.each`**: `provider_unavailable`, `unknown`, `insufficient_funds` and `disputed` send no mail and don't set `owedAnotherWay`.
  - **Bank sent back a settled refund**: `setFakeLateRefundFailure` (`expired_or_canceled_card`) plus a duplicate `deliver` of the same event id still gives one mail.

## Relationships
- `scenarios/support/doubles/payments/fake.ts`: the fake provider. The test uses `setFakeRefundFailure`, `setFakeLateRefundFailure` and `refundRefOfRecord` to script refusals.
- `src/infrastructure/adapters/mailer.ts`: mocked. This is where the tests observe the mail.
- `src/modules/payments/services/index.ts`: `paymentService` provides `getForOrder`, `retryOpenRefunds` and `settleRefundByHand`.
- `src/modules/payments/repository.ts`: `paymentRepository` reads the payment and refund ids and `providerRef`.
- `src/modules/payments/tests/deliver.ts`: `deliver` simulates a provider webhook event for the late-failure case.
- `src/modules/payments/tests/factories.ts`: `payByCard`, `refundOrderPayment` and `refundForReturn`.
- `src/modules/payments/module.ts`: `paymentsModule` is registered via `registerCheckoutModules`.
- `src/modules/inventory/index.ts`: `inventoryService` reserves stock before payment.
- `src/kernel/outbox.ts`: `settleOutboxNudges` drains the outbox.
- `src/kernel/events.ts`: `resetDomainEvents` runs after each test.
- `src/modules/users/tests/factories.ts`, `src/modules/products/tests/factories.ts` and `src/modules/orders/tests/factories.ts`: build the fixtures (`createUser`, `createProduct`, `createOrder`, `toOrderItem`).

## Notes
- The `@tests/*` helpers (`setupTestDb`, `callers`, `eventually`, `environment`, `checkout-modules`) are imported by alias, so they don't appear in the graph neighbors.
- In the "bank sent back" test, `mockEnqueueEmail` is cleared after the first refund, so only the mails from the late failure are counted.
- The return-refund test uses a hard-coded `returnId`, and its call has empty `lines` and `'0.00'` shipping.
- `src/modules/inventory/services/index.ts` and `src/modules/tax-rules/tests/integration/country-rules.test.ts` are graph neighbors, but this file shows no direct use of them.
