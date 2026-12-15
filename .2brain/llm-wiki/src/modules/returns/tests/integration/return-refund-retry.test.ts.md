---
source: src/modules/returns/tests/integration/return-refund-retry.test.ts
source_sha256: 18c0d5b7eed737053f5cdf1205eb0abbc5d94e03902f522621a1ba507ccf19d1
context_sha256: ac935cf3bf89ce103725cc5da21d08d4e36a3236500b02de1d8a8041cf4f9467
generated_at: 2026-12-14T14:07:24.928825+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/integration/return-refund-retry.test.ts

## Purpose
Integration test for a withdrawn-order return whose refund the payment provider refuses or whose post-commit work fails. It checks that the goods are still received, that the refund stays open on the payment carrying the return's id, and that the real payment sweep (`retryOpenRefunds`) completing it is what closes the return. `returns` depends on `payments`, so both modules are registered and the real sweep runs.

## Key elements
- `withdrawnOrder()`: local helper. It creates a user and a shirt product (price 30.00, 10 on hand) and an order for 2 units. It reserves inventory, creates and confirms a payment intent, and carries the order to `delivered`. It then creates a `withdrawal` return and returns `{ shirt, orderId, returnId }`.
- `beforeEach`: registers `paymentsModule` and `returnsModule` via `registerCheckoutModules`.
- `afterEach`: calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- Test 1, provider refuses refund:
  - `fakePaymentProvider.refund` rejects once.
  - `receiveReturn` still yields status `received`, and `onHand` is back to 10.
  - The payment has a `failed` refund carrying `returnId`.
  - After `retryOpenRefunds()` and `eventually`, the return is `closed` with a `closedAt` date and the payment is `succeeded`.
- Test 2, refund cannot be recorded:
  - `paymentService.openReturnRefund` rejects once.
  - `receiveReturn` throws and nothing is committed: the return stays `approved`, `onHand` stays 8, and the payment has no refunds.
  - A second `receiveReturn` succeeds with status `closed`.
- Test 3, post-commit failure:
  - `inventoryService.forgetAvailability` rejects once.
  - `receiveReturn` throws, but a `pending` refund with `returnId` is on file.
  - The sweep then closes the return.

## Relationships
- `returnService` (`../../services`), `returnRepository` (`../../repository`) and `returnsModule` (`../../module`): the subject under test and the source of state assertions.
- `paymentService`, `paymentsModule`: create and confirm intents, read refunds via `getForOrder`, run `retryOpenRefunds`, and are spied on via `openReturnRefund`.
- `fakePaymentProvider` (`scenarios/support/doubles/payments/fake.ts`): the provider double whose `refund` is mocked to fail.
- `inventoryService`: reserves stock, and `forgetAvailability` is mocked to fail in test 3.
- `resetDomainEvents` (`src/kernel/events.ts`): cleans up event state between tests.
- Factories (`users`, `products`, `orders`, `delivery` `tests/factories`): build fixtures. `carryOrderTo` ships the order and `countersOf` reads stock counters.
- `tests/support/callers.ts`: supplies `asAdmin`, `asCustomer`, `testCallerContext` and `callerContextAs`.
- `@tests/*` helpers: `setupTestDb`, `registerCheckoutModules`, `withEnvironmentOverrides` and `eventually`.

## Notes
- Tests 1 and 3 set `NODE_PAYMENT_REFUND_RETRY_MINUTES` to `'0'` via `withEnvironmentOverrides` so the sweep retries immediately. Test 2 does not.
- The return is closed asynchronously after the sweep, which is why `eventually` is used instead of a direct assertion.
- The expected `onHand` of 8 in test 2 reflects the two units of the order that are not yet restocked.
