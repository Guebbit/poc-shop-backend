---
source: tests/integration/refund-webhook.test.ts
source_sha256: 58d2f8bf2e9b34779ef969660003acecdcd3f66e87a0aefde34b68cd8338186f
context_sha256: 52eb9f3e2767b22ecaf89cdedc33f54c9d7c3bfde68a18d5addefcf9b956515b
generated_at: 2026-12-14T15:47:37.107757+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/refund-webhook.test.ts

## Purpose
Integration test proving that an operator's standalone refund (`POST /payments/:id/refunds`) produces a `payment.refunded` webhook delivery carrying the refunded amount and currency. It exercises the real module registry, because `payments` never imports `webhooks`. The wiring can't be verified by reading `module.ts`'s `publicEvents` map. It follows the same shape as `./refund-retry-webhooks.test.ts`.

## Key elements
- `setupTestDb()` — sets up the test database for the suite.
- `afterEach(resetDomainEvents)` — clears domain event state between tests.
- `paidOrder(price)` — creates a user and a product at the given price, creates an order through `orderService.create` (as admin), pays it by card with `payByCard`, and returns `{ user, order }`. The order is refundable once.
- `refundDeliveries()` — queries `webhookDeliveryRepository.findAll` for `payment.refunded` deliveries for `TEST_TENANT_ID`.
- The single test, "an admin refund fans out a payment.refunded delivery carrying the amount and currency":
  1. Registers `paymentsModule` and `webhooksModule` via `registerCheckoutModules`.
  2. Creates a `*` event-type subscription to `https://example.com/hook` as admin.
  3. Creates a paid order for `'20.00'` and refunds it with `refundOrderPayment`.
  4. Waits with `eventually` until a delivery row exists.
  5. Asserts the delivery payload contains `orderId`, `amount: '20.00'` and the refunded payment's `currency`.

## Relationships
- `@kernel/events` (`src/kernel/events.ts`): `resetDomainEvents` is called after each test.
- `@modules/payments/module` and `@modules/webhooks/module`: the only two modules registered for the test, which gives the payments-to-webhooks event wiring.
- `@modules/webhooks/services/subscriptions`: `create` makes the `*` subscription that the delivery fans out to.
- `@modules/webhooks/repository`: `webhookDeliveryRepository` is used to read the recorded deliveries.
- `@modules/orders` (`orderService`): creates the order that gets paid and refunded.
- `@modules/payments/tests/factories`: `payByCard` and `refundOrderPayment`.
- `@modules/users/tests/factories` and `@modules/products/tests/factories`: `createUser` and `createProduct`.
- `tests/support/*`:
  - `setup-test-db`
  - `checkout-modules` (`registerCheckoutModules`)
  - `callers` (`callerAs`, `asAdmin`, `callerContextAs`, `TEST_TENANT_ID`)
  - `eventually`
  - `response` (`asSuccess`)

## Notes
- `markRefunded` fires `PAYMENT_REFUNDED` fire-and-forget, so the delivery row appears after `refundPayment` resolves. The test polls with `eventually` instead of asserting immediately. The delivery needs two Mongo round-trips (`findEnabled`, then `create`).
- A `*` subscription needs the read rule for every event, so only an admin can create one. A refusal makes the test fail at the `asSuccess` call during subscription setup.
- The `currency` is read from the refund result (`refunded.data.payment.currency`) rather than hardcoded.
