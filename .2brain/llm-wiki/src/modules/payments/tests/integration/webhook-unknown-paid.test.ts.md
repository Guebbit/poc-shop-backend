---
source: src/modules/payments/tests/integration/webhook-unknown-paid.test.ts
source_sha256: 96a8efaebcf6b8980b9cc671a105e692dcc3eace3ac544c43eec98f01aa5e87e
context_sha256: 233b5327dbb8c822bf32220cde60fada1ad71066310c2365ede22dbd5a808ee0
generated_at: 2026-12-19T12:03:44.628211+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/webhook-unknown-paid.test.ts

## Purpose
Integration test for the payments webhook when a signed event names a provider intent that has no local payment row (e.g. after the reaper deleted it). The service asks the provider what became of the intent. A `succeeded` answer means money was taken with no order, so it is counted in the `PaymentSucceededForUnknownPayment` metric and logged. Any other answer is not counted. In both cases the webhook still answers 204.

## Key elements
- `setupTestDb()` sets up the test database. `afterEach` calls `jest.restoreAllMocks()`.
- `unknownPaid()` reads the current value of `paymentUnknownSucceededTotal`, returning 0 if there are no values.
- `deliverSucceeded(providerRef)` builds a signed `succeeded` event with `signFakeDelivery` and POSTs it to `/payments/webhook/fake`.
- `paidThenReaped()` is a fixture. It creates a user, a product (price 25.00, 10 on hand) and an order of 2 items, then creates a payment intent. It confirms the intent at the fake provider with `pm_card_visa`, deletes the payment row, and returns the `providerRef`.
- Test cases:
  - Money the provider took: the response is 204, the counter rises by 1, and `logger.error` is called with `providerRef`, `provider: 'fake'`, `amountReceived: '50.00'` and `currency: 'EUR'`.
  - An unknown intent (`pi_never_seen`), which the fake reports as open: the response is 204 and the counter is unchanged.
  - The provider cannot be asked (`retrieve` rejects once): the response status is 500 or higher so the provider retries, and the counter is unchanged.

## Relationships
- `scenarios/support/doubles/payments/fake.ts` provides `fakePaymentProvider`, used to `confirm` and `retrieve`, and `signFakeDelivery`, used to sign webhook deliveries.
- `tests/support/http.ts` provides `api()`, the HTTP client for the webhook call.
- `tests/support/setup-test-db.ts` provides the DB lifecycle.
- `tests/support/callers.ts` provides `asCustomer`, the caller identity for creating the intent.
- `src/modules/users/tests/factories.ts` provides `createUser`.
- `src/modules/products/tests/factories.ts` provides `createProduct`.
- `src/modules/orders/tests/factories.ts` provides `createOrder` and `toOrderItem`.
- `src/modules/payments/services/index.ts` provides `paymentService`, used to create the intent.
- `src/modules/payments/repository.ts` provides `paymentRepository`, used to look up the payment by order id.
- `src/modules/payments/model.ts` provides `paymentModel`, used to delete the payment row.
- `src/modules/payments/metrics.ts` provides the `paymentUnknownSucceededTotal` counter that is asserted on.
- `src/infrastructure/adapters/logger.ts` provides `logger`, whose `error` method is spied on.

## Notes
- The counter is compared against a `before` snapshot, not an absolute value, so the tests do not depend on its starting state.
- The "provider cannot be asked" test mocks `fakePaymentProvider.retrieve` with `mockRejectedValueOnce`. Only the status range (>= 500) is asserted, not an exact code.
- `tests/support/api.ts` is a graph neighbor, but this file imports `api` from `@tests/http`.
