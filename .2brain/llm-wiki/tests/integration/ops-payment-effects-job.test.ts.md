---
source: tests/integration/ops-payment-effects-job.test.ts
source_sha256: b99ddb6a37b86ae8dcb8e95764888fdf319f1ed17b446bd5c91a4d45b1af103f
context_sha256: 96c45f51aff1ed344372d15f7a7e086847231fe9eaa0cd7a595a3e4a9b34aae2
generated_at: 2026-12-14T15:44:21.826870+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/ops-payment-effects-job.test.ts

## Purpose
Integration test for the `sweep:payment-effects` job (the payment reconcile sweep), run the way `npm run job` runs it. It verifies that when the sweep settles a payment whose webhook never arrived, the "payment received" email is sent in that same run. The job does not wait for a separate `sweep:outbox` process.

## Key elements
- `mockEnqueueEmail`: a Jest mock of `enqueueEmail` from the mailer adapter. The rest of the mailer module is the real implementation (`jest.requireActual`), so only the send is doubled. The buyer lookup and mail build run for real.
- `sweepPaymentEffects()`: finds the job named `sweep:payment-effects` in `paymentsJobs`. It throws if the job is not declared.
- `chargedAtProvider()`: sets up an order whose card the provider charged but for which no webhook was seen.
  - It registers the checkout modules with `paymentsModule`.
  - It creates a user, a product (price `25.00`, 10 on hand), and an order with 2 items.
  - It creates a payment intent via `paymentService.createIntent`.
  - It looks up the payment with `paymentRepository.findByOrderId`.
  - It confirms the charge through `fakePaymentProvider.confirm(..., 'pm_card_visa')`.
  - It then resets domain events and clears the mock to simulate a fresh process.
- Test cases, both run with `NODE_PAYMENT_RECONCILE_MINUTES: '0'` via `withEnvironmentOverrides`:
  - **Mails the buyer in the same run that settles the payment:** calls `prepareJob()` and then `runJobWork(...)`. It expects exactly one `payments.payment-received` mail, addressed to `order.email`.
  - **Sends nothing when the run settles nothing:** with no charged order, `enqueueEmail` is never called.
- `afterEach`: calls `resetDomainEvents()` and `jest.restoreAllMocks()`.

## Relationships
- `scripts/ops/prepare-job.ts`: supplies `prepareJob` (boots the job like the app) and `runJobWork` (runs the job's work). These are the code under test.
- `src/modules/payments/jobs.ts`: supplies `paymentsJobs`, the source of the sweep job definition.
- `src/modules/payments/module.ts`, `src/modules/payments/services/index.ts` and `src/modules/payments/repository.ts`: the payments module is registered for the test. The service creates the intent and the repository reads the payment record.
- `scenarios/support/doubles/payments/fake.ts`: `fakePaymentProvider` simulates the provider-side charge.
- `src/infrastructure/adapters/mailer.ts`: `enqueueEmail` is mocked and the rest is kept real.
- `src/kernel/events.ts`: `resetDomainEvents` clears event wiring between steps and tests.
- `tests/support/setup-test-db.ts`, `tests/support/checkout-modules.ts`, `tests/support/callers.ts` and `tests/support/environment.ts`: provide DB setup, module registration, `asCustomer`, and environment overrides.
- `src/modules/users/tests/factories.ts`, `src/modules/products/tests/factories.ts` and `src/modules/orders/tests/factories.ts`: provide the `createUser`, `createProduct`, `createOrder` and `toOrderItem` fixtures.

## Notes
- `resetDomainEvents()` is called after setup so that nothing is wired when the job starts. `prepareJob()` has to wire the handlers itself, as a new process would.
- The module comment explains that the sweep runs in a different process and minute from `sweep:outbox`. The test therefore asserts that the email is enqueued within the job run itself.
