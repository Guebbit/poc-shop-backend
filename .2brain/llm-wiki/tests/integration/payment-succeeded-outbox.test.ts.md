---
source: tests/integration/payment-succeeded-outbox.test.ts
source_sha256: ef998d4fd34e490a454ecec2828ac2db83cca48285a357e002ef367020c4b023
context_sha256: 279335a055122da10268d11ce1dedd2c664ecc609cb111a1bc44b83ce77b9cbe
generated_at: 2026-12-14T15:45:37.028145+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/payment-succeeded-outbox.test.ts

## Purpose
Integration test for the full path a `payment.succeeded` event takes through the outbox, using the real `payments` and `webhooks` modules. It verifies that a settlement yields exactly one webhook delivery per subscription, and that a duplicate publish of the same event does not create a second delivery. It references `docs/modules/payments.md#why-payment-succeeded-is-written-in-the-settlement-transaction`.

## Key elements
- **`setupTestDb()`**: sets up the test database for the suite.
- **`beforeEach`**: registers `paymentsModule` and `webhooksModule` via `registerCheckoutModules`. It also creates a webhook subscription for tenant `default`, URL `https://example.test/inbox`, event type `payment.succeeded`, with one secret from `mintRingSecret()`.
- **`afterEach`**: calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- **`settledOrder()`**: helper that creates a user and a product (`onHand: 10`), creates an order through `orderService.create` as an `admin` caller, and pays it with `payByCard`. The settlement commits and its outbox row waits for the relay.
- **Test: reaches the subscriber**: after `settleOutboxNudges()` and `relayOutbox()`, there is exactly one delivery. Its `eventType` is `payment.succeeded`, its payload has `orderId`, and its `subjectId` is the order id.
- **Test: duplicate publish**: resets the outbox row to `pending` to simulate a relay that crashed before marking it published. A second `relayOutbox()` reports `published: 1`, but there is still one delivery with the same `eventId`.
- **Test: event id preserved**: the delivery's `eventId` equals the outbox row's `_id`.
- **Test: failed fan-out is retried**: a one-time mocked rejection of `webhookDeliveryRepository.create` leaves the row `pending` with `attempts: 1` and no deliveries. After `nextAttemptAt` is reset, the next relay publishes it (`published: 1, retried: 0`) and one delivery exists.

## Relationships
- **`@kernel/outbox`**: supplies `outboxEventModel` (read and mutated directly to simulate crash or retry), `relayOutbox`, and `settleOutboxNudges`.
- **`@kernel/events`**: `resetDomainEvents` clears event state between tests.
- **`@modules/payments/module`** and **`@modules/webhooks/module`**: the real modules registered through `tests/support/checkout-modules.ts`.
- **`@modules/orders`** (`src/modules/orders/index.ts`): imported for `orderService`, which `settledOrder()` uses to create the order.
- **`@modules/webhooks/repository`**: `webhookSubscriptionRepository` seeds the subscription. `webhookDeliveryRepository` is queried for results and spied on to inject a failure.
- **`@modules/webhooks/secrets`**: `mintRingSecret` provides the subscription secret.
- **Test support**: `setup-test-db.ts`, `callers.ts` (`callerContextAs`) and `response.ts` (`asSuccess`) provide the DB setup, the caller context, and response unwrapping. `payByCard` comes from the payments factories, `createUser` from the users factories, and `createProduct` from the products factories.

## Notes
- The settlement's own outbox nudge acts as the first relay pass. In the retry test, the mocked `create` failure hits that pass.
- Tests force redelivery by editing outbox rows directly (`status`, `nextAttemptAt`, `publishedAt`) rather than waiting on real timers.
- The test's comments state that the outbox event id is reused as the webhook event id, which is what makes duplicate publishes idempotent.
