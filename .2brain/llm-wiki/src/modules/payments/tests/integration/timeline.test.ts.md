---
source: src/modules/payments/tests/integration/timeline.test.ts
source_sha256: af37ecce339fa9cafa6c38af56058cb9bc742bab94adc59495c1db7bcaf2547d
context_sha256: de7ff1ed27d7f515a22041ce1970bc502552e5272b9d1f6b6089342896a9a3d7
generated_at: 2026-12-19T12:03:30.386760+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/timeline.test.ts

## Purpose
Integration test (real Mongo, through the services' public API) for what the payments module writes to an order's timeline. It covers the settled payment and who recorded it, a decline, and each refund's three moments: issued, settled and failed. It checks that rows carry only ids, money and closed codes, never provider wording, and that they commit with the fact they describe.

## Key elements
- `setupTestDb()`, `seedStartingRates`, `registerCheckoutModules([paymentsModule])`: per-test setup. An `afterEach` calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- `paidOrder()`: helper that creates a user, a 50.00 product and an order of 2 units. It creates a payment intent, confirms it with `pm_card_visa`, and returns `{ user, orderId }`.
- `refund(orderId, amount)`: helper that refunds as operator `admin-1`, via `refundOrderPayment` from `../factories`.
- `describe('the payment')`:
  - A card payment writes `paid` with `method: 'card'` and no `actor`.
  - An offline payment (cash, recorded by `cashier-1`) writes `actor` and `method: 'cash'`.
  - `recordDecline` writes one `payment_declined` row with a `paymentId`. A repeated call writes nothing more, so a decline that lost its race leaves no row.
- `describe('a refund')`:
  - A successful refund writes `refund_issued` and `refund_settled`. Both have the same `refundId`, the operator, the amount, the currency and the reason `goodwill`.
  - A provider failure writes `refund_failed` with `failureReason: 'insufficient_funds'`, and the raw provider text never appears in the rows.
  - The retry sweep (`retryOpenRefunds`) writes one failure row for repeated identical failures. A different reason (`declined`) adds a new row, and the stored refund's `attempts` ends at 4.
  - The buyer's timeline hides `refund_failed`. Staff see it.

## Relationships
- Uses `paymentService` (`createIntent`, `confirmPayment`, `recordOfflinePayment`, `retryOpenRefunds`) from `payments/services`, and `recordDecline` from `payments/services/announce`.
- Uses `orderService` from `@modules/orders` to place orders. Uses `createOrder`, `toOrderItem`, `timelineOf` and `timelineAs` from the orders test factories to read timelines.
- Reads the stored payment through `paymentRepository` (`payments/repository`) to inspect refund attempts.
- Mocks the refund method of `fakePaymentProvider` (from `scenarios/support/doubles/payments/fake`) to reject with `PaymentProviderError` from `payments/providers`.
- Registers `paymentsModule` from `payments/module`.
- Uses `resetDomainEvents` from `@kernel/events`.
- Uses the user, product and tax-rules factories (`createUser`, `createProduct`, `seedStartingRates`) for fixtures.
- Gets caller helpers from `@tests/callers`, `withEnvironmentOverrides` from `@tests/environment`, and test DB setup from `@tests/setup-test-db`.

## Notes
- The retry test sets `NODE_PAYMENT_REFUND_RETRY_MINUTES` to `'0'` so the sweep retries immediately. It queues four rejections: three `insufficient_funds`, then `declined`.
- The refund `data` union needs an `'refundId' in data` check before `refundId` can be read.
- In the buyer-visibility test, the provider is mocked to reject with a plain `Error('down')`, not a `PaymentProviderError`. The refund call still resolves with `success: true, status: 201`.
