---
source: tests/integration/journeys/the-provider-disagrees.test.ts
source_sha256: 2183f4a00405f620fbfb94881b32dc55e747915789b317951f50042de3d88ab2
context_sha256: 04fe08818b668f2ea16bf6a7ec6fa4f4a21ba52af38b7201f374d1d3279a7444
generated_at: 2026-12-14T15:41:35.925704+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/the-provider-disagrees.test.ts

## Purpose
An integration "journey" test with three short scenarios that only the fake payment provider's levers can reach: the provider reports the wrong amount, refuses a refund, or settles a payment without the server's involvement. Each scenario ends by asserting that no money or stock is out of place.

## Key elements
- `providerRef(paymentId)`: builds the provider-side name (`fake_pi_<paymentId>`) that every fake-provider lever is keyed by.
- **"the provider reports the wrong amount"**: uses `setFakeReceipt` to report an amount 1 less than the order total, then confirms the card. Expects:
  - a 409 on confirm and a `canceled` order;
  - a payment whose amount and `amountRefunded` both equal the short amount, with one `succeeded` refund;
  - stock back at `{ onHand: 10, reserved: 0 }`;
  - no `payments.payment-received` mail;
  - a `payment.amount_mismatch` audit entry.
- **"the provider refuses a refund"**: pays by card, spies on `fakePaymentProvider.refund`, and sets `setFakeRefundFailure(ref, 'provider_unavailable')`. It then cancels the order and expects one `failed` refund. After the failure is cleared and the date advanced by 61s, `drain('sweep:payment-effects')` should settle the refund. The test checks that:
  - `refund` was called twice, with the same `idempotencyKey` both times;
  - `amountRefunded` equals the order total;
  - stock is released.
- **"the provider settles a payment behind the server's back"**: confirms with `pm_card_authentication_required`, leaving the order `pending`. It then uses `setFakeOutcome` to mark the payment `succeeded` at the provider and calls `POST /payments/:id/sync`. Expects:
  - the order becomes `paid`;
  - `amountRefunded` is `'0.00'`;
  - stock is `{ onHand: 10, reserved: 1 }`;
  - exactly one `payments.payment-received` mail.
- Setup: `setupTestDb()`, `useOutboxMail` in `beforeEach`, and `jest.useRealTimers()` plus `jest.restoreAllMocks()` in `afterEach`.

## Relationships
- `scenarios/support/doubles/payments/fake.ts`: supplies `fakePaymentProvider` and the levers `setFakeOutcome`, `setFakeReceipt` and `setFakeRefundFailure`. The `levers.ts` neighbor is not imported directly here.
- `@tests/journey-orders` (`tests/support/journey-orders.ts`): scenario helpers `newShopper`, `placeOrder`, `openIntent`, `confirmCard`, `payByCard`, `orderOf`, `paymentOf` and `stockOf`.
- `@tests/http` (`tests/support/http.ts`): `api` and `authenticateAs('admin')`, used for direct `/audit`, `/orders/:id/cancel` and `/payments/:id/sync` calls.
- `@tests/clock` (`tests/support/clock.ts`): `freezeDate` and `advanceDate`, used to age the failed refund past the sweep threshold.
- `@tests/drain` (`tests/support/drain.ts`): `drain` runs queued background work, including the named `sweep:payment-effects` job.
- `@tests/journey-mail` (`tests/support/journey-mail.ts`): `useOutboxMail` and `mailsTo`.
- `@tests/body-of` (`tests/support/body-of.ts`): `bodyOf` validates responses against generated Zod response schemas.
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effects.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb` provisions the test database.
- `@modules/products/tests/factories` (`src/modules/products/tests/factories.ts`): `createProduct` seeds products with `onHand: 10`.

## Notes
- The refund-retry test relies on `NODE_PAYMENT_REFUND_RETRY_MINUTES` being 1. The sweep only retries records older than that, hence the 61,000 ms `advanceDate`.
- The mismatch scenario's refund amount is the amount actually received, not the order total.
- `tests/support/api.ts` is a graph neighbor, but the file imports `api` through `@tests/http`.
