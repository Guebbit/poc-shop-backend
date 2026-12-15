---
source: tests/cross-cutting/webhook-event-producers.test.ts
source_sha256: ae49e7496f435dd55e22333de8e05c2bf9625c6e156ade31af7723c1598d630c
context_sha256: c6cbf1669eae925fa8e1bb1c6dcc8a30fcd2f512f7bd4e7e4f6b9f7aeddcf5ec
generated_at: 2026-12-14T15:31:54.491147+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/webhook-event-producers.test.ts

## Purpose
Cross-cutting test for the shop half of the webhook-event rule: every event declared in the `orders`, `payments` and `returns` modules' `asyncapi.webhooks.yaml` has a real producer, and no producer emits an undeclared event. The core half (users, notes) lives in `tests/cross-cutting/webhook-event-producers-core.test.ts`. It triggers every underlying domain event and compares the resulting set of delivery `eventType`s against the declared catalogue.

## Key elements
- `setupTestDb()` — sets up the test database.
- `ORDER_ID` / `PAYMENT_ID` — valid-looking Mongo ids. They differ so a payment's `orderId` isn't confused with the order's own id. `ORDER_ID` is also needed because `payments`' `ORDER_CANCELED` listener looks the order up by it.
- `REGISTERED_OWNERS` — `['orders', 'payments', 'returns']`, the modules whose declared events must fire.
- `declaredCatalog()` — wraps `declaredWebhookEvents(REGISTERED_OWNERS)` to return the declared event names.
- `createCatchAllSubscription()` — creates a `'*'` subscription (default tenant, `https://example.test/inbox`, secret from `mintRingSecret()`), so any fan-out creates a delivery row.
- Test 1, "every declared event is produced, and nothing else is" — creates the subscription, then emits the domain events with synthetic payloads:
  - Orders: `ORDER_CREATED`, `ORDER_STATUS_CHANGED` (twice, with `to` set to `paid` and then `shipped`), `ORDER_CANCELED`, `ORDER_REDACTED`.
  - Payments: `PAYMENT_SUCCEEDED`, `PAYMENT_FAILED`, `PAYMENT_REFUNDED`, `PAYMENT_REFUND_FAILED`, `PAYMENT_REFUND_REVERSED`, `PAYMENT_DISPUTE_OPENED`, `PAYMENT_DISPUTE_UPDATED`.
  - Returns: `RETURN_REQUESTED`, `RETURN_RECEIVED`, `RETURN_CLOSED`.

  It then reads the deliveries (limit 100) and asserts the sorted set of `eventType`s equals the sorted catalogue.
- Test 2, "GET /webhooks/events lists exactly what the registered modules declare" — asserts that the webhooks service's `listWebhookEventCatalog` (called with `callerAs('admin')`) returns the same names as the catalogue.

## Relationships
- `src/kernel/registry.ts` — `registerModules([orders, payments, returns, webhooks])` runs in `beforeEach`. The registry indirection is real: the `onRegistered` hook in `src/modules/webhooks/module.ts` resolves the other modules' `publicEvents` and wires the subscriber.
- `src/kernel/events.ts` — provides `emitDomainEvent` and `resetDomainEvents` (called in `afterEach`).
- `src/modules/orders/index.ts`, `src/modules/payments/index.ts`, `src/modules/returns/index.ts` — export the domain-event constants emitted here.
- `src/modules/orders/module.ts`, `src/modules/payments/module.ts`, `src/modules/returns/module.ts` — the module definitions that are registered.
- `src/modules/webhooks/module.ts` — registered; its subscriber produces the deliveries under test.
- `src/modules/webhooks/repository.ts` — `webhookSubscriptionRepository` creates the subscription, and `webhookDeliveryRepository` reads back the deliveries.
- `src/modules/webhooks/secrets.ts` — `mintRingSecret` supplies the subscription's secret.
- `src/modules/webhooks/services/index.ts` — exports `webhooksService`, whose `listWebhookEventCatalog` is used in the second test.
- `tests/support/setup-test-db.ts`, `tests/support/callers.ts` (`callerAs`), `tests/support/webhook-events.ts` (`declaredWebhookEvents`) — test helpers.

## Notes
- Events are driven from the domain-event bus, not HTTP, and nothing hardcodes which domain events map to which public ones.
- All of `orders`, `payments` and `returns` must be registered. With only `webhooksModule`, the `publicEvents` lookup would be empty and no events would be produced.
- One domain event can yield more than one public event. `order.paid` and `order.shipped` both derive from `ORDER_STATUS_CHANGED`, which is why it is emitted twice with different `to` values.
- The assertion compares the set of event types, so a missing producer and an undeclared extra event both fail it.
