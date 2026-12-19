---
source: tests/integration/journeys/the-provider-disagrees.test.ts
source_sha256: f3ca7f546d476d905fab9ff37533a9a600d6670dcead8a44ccf3dde5817026af
context_sha256: eb653e768840f45e0f8dd4a4bd1886cf83024fc05004d8e27de5243b491a7ac7
generated_at: 2026-12-19T12:36:15.585119+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/the-provider-disagrees.test.ts

## Purpose
An integration "journey" test file with three short scenarios that only the fake payment provider's levers can reach: the provider reports the wrong amount, refuses a refund, or settles a payment without the server being told. Each scenario must end with no money and no stock out of place.

## Key elements
- `providerRef(paymentId)`: builds the provider-side name `fake_pi_<paymentId>`, which every fake-provider lever is keyed by.
- **"the provider reports the wrong amount"**: uses `setFakeReceipt` to make the provider receive 1 less than the order total. Expects the confirm to return 409 and the order to become `canceled`. The collected amount is refunded, with a single `succeeded` refund. Stock returns to `{ onHand: 10, reserved: 0 }`. No `payments.payment-received` mail is sent, and the audit log contains `payment.amount_mismatch`.
- **"the provider refuses a refund"**: freezes time, pays by card, then uses `setFakeRefundFailure(ref, 'provider_unavailable')` and cancels the order. The refund ends up `failed`. The failure is then cleared, the clock advances 61s, and `drain('sweep:payment-effects')` runs the sweep. The sweep completes the refund (`succeeded`, `amountRefunded` equals the total). `fakePaymentProvider.refund` is spied on: it is called twice with the same `idempotencyKey`, and stock is restored.
- **"the provider settles a payment behind the server's back"**: confirms with `pm_card_authentication_required`, which leaves the order `pending`. `setFakeOutcome` then marks the payment `succeeded` at the provider. `POST /payments/:id/sync` reconciles it: the order becomes `paid`, `amountRefunded` is `'0.00'`, stock is `{ onHand: 10, reserved: 1 }`, and exactly one payment-received mail is sent.
- **Setup hooks**: `setupTestDb()`, `seedStartingRates`, `useOutboxMail`, and an `afterEach` that restores real timers and mocks.

## Relationships
- `scenarios/support/doubles/payments/fake.ts` provides `fakePaymentProvider`, `setFakeOutcome`, `setFakeReceipt` and `setFakeRefundFailure`, the levers that drive these cases. The test imports them via the `@scenarios/...` alias.
- `tests/support/journey-orders.ts` provides the flow helpers: `newShopper`, `placeOrder`, `openIntent`, `confirmCard`, `payByCard`, `orderOf`, `paymentOf` and `stockOf`.
- `tests/support/journey-mail.ts` provides `useOutboxMail` and `mailsTo`, used to check mail counts.
- `tests/support/http.ts` provides `api` and `authenticateAs('admin')`. `tests/support/body-of.ts` (`bodyOf`) validates responses against generated response schemas.
- `tests/support/clock.ts` provides `freezeDate` and `advanceDate`. `tests/support/drain.ts` provides `drain`, which runs queued background work or a named sweep.
- `tests/support/setup-test-db.ts` provides `setupTestDb`. `tests/support/contract.ts` is imported for its side effects only (`@tests/contract`).
- `src/modules/products/tests/factories.ts` (`createProduct`) and `src/modules/tax-rules/tests/factories.ts` (`seedStartingRates`) supply seed data.
- `scenarios/support/doubles/payments/levers.ts` and `tests/support/api.ts` are graph neighbors, but this file does not import them directly.

## Notes
- The refund sweep only retries records older than `NODE_PAYMENT_REFUND_RETRY_MINUTES`, which is 1 in tests. That is why the test advances the clock by 61,000 ms.
- The refund-retry test asserts that the first and second `refund` calls share one idempotency key, which guards against double refunds.
- `drain()` is called after actions so asynchronous effects settle before assertions.
