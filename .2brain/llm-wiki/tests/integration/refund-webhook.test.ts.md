---
source: tests/integration/refund-webhook.test.ts
source_sha256: e18aa530076adb83df808ec5948e134a87ce582ce87fba2f8d21167f1b677770
context_sha256: a5769eaf586fb9a68f6872bd74926f5e698b52b4058182672a68a423f035d121
generated_at: 2026-12-19T12:37:45.582026+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/refund-webhook.test.ts

## Purpose
Integration test proving that an operator's standalone refund (`POST /payments/:id/refunds`) fans out a `payment.refunded` webhook delivery carrying the refunded amount and currency. It exercises the real module registry, because `payments` never imports `webhooks`. That makes this test the only proof of the wiring, short of reading `publicEvents` in `module.ts`. It follows the same shape as `./refund-retry-webhooks.test.ts`.

## Key elements
- `setupTestDb()` / `beforeEach(seedStartingRates)`: sets up the test database and seeds starting tax rates before each test.
- `afterEach(resetDomainEvents)`: clears domain event state between tests.
- `paidOrder(price)`: creates a user and a product, creates an order through `orderService.create` as admin, and pays it by card with `payByCard`. It returns `{ user, order }`, an order that can be refunded once.
- `refundDeliveries()`: queries `webhookDeliveryRepository.findAll` for `payment.refunded` deliveries on `TEST_TENANT_ID`.
- The single test, "an admin refund fans out a payment.refunded delivery carrying the amount and currency":
  1. Registers `paymentsModule` and `webhooksModule` via `registerCheckoutModules`.
  2. Creates an admin `*` subscription to `https://example.com/hook`.
  3. Pays a `20.00` order and refunds it with `refundOrderPayment`.
  4. Polls with `eventually` until a delivery row exists.
  5. Asserts the delivery payload matches `orderId`, `amount: '20.00'` and the refunded payment's `currency`.

## Relationships
- `@kernel/events` (`src/kernel/events.ts`): `resetDomainEvents` is called after each test.
- `@modules/orders` (`orderService`): creates the order under test.
- `@modules/payments/module` and `@modules/webhooks/module`: registered together so the event-to-webhook path runs for real.
- `@modules/webhooks/services/subscriptions`: `create` makes the wildcard subscription.
- `@modules/webhooks/repository`: `webhookDeliveryRepository` is read to verify the recorded delivery.
- Factories from `payments`, `products`, `users` and `tax-rules` (`payByCard`, `refundOrderPayment`, `createProduct`, `createUser`, `seedStartingRates`): build the fixtures.
- `tests/support` helpers: `callers` (`callerAs`, `asAdmin`, `callerContextAs`, `TEST_TENANT_ID`), `checkout-modules` (`registerCheckoutModules`), `eventually` (polling) and `response` (`asSuccess`).

## Notes
- A `*` subscription needs every event's read rule, so only an admin can create one. A refusal makes the setup `asSuccess` call fail.
- `markRefunded` fires `PAYMENT_REFUNDED` fire-and-forget, so the delivery row appears after `refundPayment` resolves. This takes two Mongo round-trips (`findEnabled`, then `create`). The test therefore polls with `eventually` and does not assert immediately.
