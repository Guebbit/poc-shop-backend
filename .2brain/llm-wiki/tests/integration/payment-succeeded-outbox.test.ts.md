---
source: tests/integration/payment-succeeded-outbox.test.ts
source_sha256: 6ce1027e370e729cd759d0440d16ff61a933c1419545b7b5695c4b0e90ea6666
context_sha256: 813b3c1ccf9f2fd934621f6cc5b79650d3323802e60d827f7564f1a952634eac
generated_at: 2026-12-19T12:37:21.824835+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/payment-succeeded-outbox.test.ts

## Purpose
Integration test for the full path a `payment.succeeded` event takes through the outbox. It registers the real `payments` and `webhooks` modules. It checks that a settlement produces exactly one webhook delivery per subscription, and that publishing the same event twice does not create a second delivery. Its header comment links to a docs section on why `payment.succeeded` is written in the settlement transaction.

## Key elements
- **Setup**:
  - `setupTestDb()` and `seedStartingRates` prepare the database.
  - A `beforeEach` calls `registerCheckoutModules([paymentsModule, webhooksModule])`. It then creates a webhook subscription for tenant `default`. The subscription has URL `https://example.test/inbox`, event type `payment.succeeded`, and a secret from `mintRingSecret()`.
  - `afterEach` calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- **`settledOrder()`**: a helper. It creates a user and a product with 10 on hand, then creates an order through `orderService` using an admin caller context. It pays the order with `payByCard` and returns the order. The settlement commits and its outbox row waits for the relay.
- **Tests**:
  1. After `settleOutboxNudges()` and `relayOutbox()`, there is one delivery. Its `eventType` is `payment.succeeded`, its payload has the `orderId`, and its `subjectId` is the order id.
  2. A duplicate publish creates no second delivery. The test resets the outbox row to `pending` and clears `publishedAt`, which simulates a relay that crashed after publishing but before marking the row. It relays again (`published: 1`) and still finds one delivery with the same `eventId`.
  3. The delivery's `eventId` equals the outbox row's `_id`.
  4. A failed fan-out is retried, not swallowed. `webhookDeliveryRepository.create` is mocked to reject once. The row stays `pending` with `attempts: 1` and there are no deliveries. After `nextAttemptAt` is reset, the next relay reports `published: 1, retried: 0` and creates one delivery.

## Relationships
- `@kernel/outbox`: provides `outboxEventModel`, `relayOutbox` and `settleOutboxNudges`, which drive and inspect the outbox.
- `@kernel/events`: `resetDomainEvents` clears event state between tests.
- `@modules/payments/module` and `@modules/webhooks/module`: the real modules under test, registered through `tests/support/checkout-modules`.
- `@modules/webhooks/repository`: the subscription and delivery repositories are used to seed and assert, and `create` is spied on in the retry test.
- `@modules/webhooks/secrets`: `mintRingSecret` supplies the subscription secret.
- `@modules/orders` (`src/modules/orders/index.ts`): exports `orderService`, which the test uses to create orders.
- Support and factories:
  - `tests/support/callers` (`callerContextAs`)
  - `tests/support/response` (`asSuccess`)
  - `users`, `products`, `payments` (`payByCard`) and `tax-rules` (`seedStartingRates`) test factories

## Notes
- In the retry test, the settlement's own nudge is the first relay pass, and the mocked `create` fails during that pass.
- The `@tests/...` imports are aliases. The neighbor paths suggest they resolve to `tests/support/*`, but the file doesn't show this.
