---
source: tests/cross-cutting/webhook-event-producers-core.test.ts
<<<<<<< HEAD
source_sha256: ac3122857ecd9bcaf2d16a0de433fce4d6347fa4ecdf95e7b9ec385266494518
context_sha256: 1e5ddbc1a6d4e2aaddf5472e687a313bbc7e0e0e2540bd1cf700dd118216203d
generated_at: 2026-12-14T15:31:35.841977+00:00
=======
source_sha256: f51a667f14346a1c8b211856358cc40995b482c4cd5e329a488f7047b476f276
context_sha256: 1e5ddbc1a6d4e2aaddf5472e687a313bbc7e0e0e2540bd1cf700dd118216203d
generated_at: 2026-12-19T06:30:12.872359+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/webhook-event-producers-core.test.ts

## Purpose
<<<<<<< HEAD
Cross-cutting test enforcing one rule, in both directions, for the core modules' webhook events (`users` and `notes`): every event declared in their `asyncapi.webhooks.yaml` fragments has a real producer, and the `webhooks` subscriber produces nothing outside the declared catalogue. It is the core twin of `webhook-event-producers.test.ts`, which covers the shop's modules (orders, payments, returns).

## Key elements
- `REGISTERED_OWNERS` — `['notes', 'users']`, the modules whose declared events must fire.
- `declaredCatalog()` — returns the declared event names for those owners via `declaredWebhookEvents`.
- `createCatchAllSubscription()` — creates a webhook subscription (tenant `default`, `eventTypes: ['*']`, one minted ring secret) so any fan-out reaches it.
- `SOME_ID` — a syntactically valid Mongo id used in synthetic payloads.
- Test 1, "every declared event is produced, and nothing else is" — emits `USER_ERASED`, `USER_PROFILE_CHANGED` and `NOTE_PUBLISHED` with synthetic payloads. It reads all delivery rows and asserts the sorted set of `eventType`s equals the sorted declared catalogue.
- Test 2, "GET /webhooks/events lists exactly what the registered modules declare" — calls `listWebhookEventCatalog` on the webhooks service (as the `admin` caller) and compares the sorted names to the declared catalogue.
- `beforeEach` registers `noteModule`, `usersModule` and `webhooksModule`. `afterEach` calls `resetDomainEvents()`.

## Relationships
- `src/kernel/events.ts` — provides `emitDomainEvent` (drives the bus) and `resetDomainEvents` (teardown).
- `src/kernel/registry.ts` — `registerModules` supplies the real registry indirection. The webhooks module's `onRegistered` hook resolves each module's `publicEvents` through it.
- `src/modules/users/index.ts` and `src/modules/notes/index.ts` — supply the domain event constants (`USER_ERASED`, `USER_PROFILE_CHANGED`, `NOTE_PUBLISHED`).
- `src/modules/users/module.ts` and `src/modules/notes/module.ts` — the module definitions to register.
- `src/modules/webhooks/module.ts` — the subscriber under test.
- `src/modules/webhooks/repository.ts` — creates the subscription and reads back the delivery rows.
- `src/modules/webhooks/secrets.ts` — `mintRingSecret` supplies the subscription's secret.
- `src/modules/webhooks/services/index.ts` — `webhooksService` backs the catalogue test.
- `tests/support/setup-test-db.ts`, `tests/support/callers.ts` and `tests/support/webhook-events.ts` — provide the DB setup, the `callerAs` helper and `declaredWebhookEvents`. Tests import them through the `@tests/*` aliases.

## Notes
- The owner modules must be registered along with `webhooksModule`, because the webhooks hook subscribes to their `publicEvents`.
- The comparison is on the set of event types, so a delivery's `eventType` repeating does not matter. The test fails if an event is declared but not emitted, or if one is emitted that the catalogue doesn't declare.
- Adding a new declared event to `users` or `notes` requires adding a matching `emitDomainEvent` call here.
=======
A cross-cutting test enforcing both directions of one rule for the core modules' webhook events. Every event declared in the `users` and `notes` modules' `asyncapi.webhooks.yaml` fragments must have a real producer. The `webhooks` subscriber must not fan out any event the catalogue doesn't declare. The test checks that the set of produced event types equals the declared catalogue exactly.

## Key elements
- `setupTestDb()` — sets up the test database for the suite.
- `SOME_ID` — a syntactically valid Mongo id, used for payloads that only need the right shape.
- `REGISTERED_OWNERS` — `['notes', 'users']`, the owners whose declared events must fire.
- `declaredCatalog()` — returns the declared webhook event names for those owners via `declaredWebhookEvents`.
- `createCatchAllSubscription()` — mints a ring secret and creates a webhook subscription on tenant `default` with `eventTypes: ['*']`, so every producer's fan-out reaches it.
- Test 1, "every declared event is produced, and nothing else is":
  - It creates the catch-all subscription.
  - It emits `USER_ERASED`, `USER_PROFILE_CHANGED` and `NOTE_PUBLISHED` with synthetic payloads.
  - It reads back all delivery rows and collects their `eventType` values into a set.
  - It asserts that the sorted set equals the sorted declared catalogue.
- Test 2, "GET /webhooks/events lists exactly what the registered modules declare":
  - It calls `webhooksService.listWebhookEventCatalog` as an `admin` caller.
  - It compares the sorted event names with `declaredCatalog()`.

## Relationships
- `src/kernel/registry.ts` (`registerModules`) — registers `noteModule`, `usersModule` and `webhooksModule` in `beforeEach`. The owners are registered too, because their `publicEvents` are what the `onRegistered` hook in `src/modules/webhooks/module.ts` subscribes to.
- `src/kernel/events.ts` — `emitDomainEvent` triggers the producers. `resetDomainEvents` clears the bus in `afterEach`.
- `src/modules/users/index.ts`, `src/modules/users/module.ts`, `src/modules/notes/index.ts` and `src/modules/notes/module.ts` — supply the event constants `USER_ERASED`, `USER_PROFILE_CHANGED` and `NOTE_PUBLISHED`, and the module definitions.
- `src/modules/webhooks/module.ts` — `webhooksModule` is registered so its hook subscribes to the owners' public events.
- `src/modules/webhooks/repository.ts` — `webhookSubscriptionRepository` creates the subscription. `webhookDeliveryRepository` reads back the deliveries.
- `src/modules/webhooks/secrets.ts` — `mintRingSecret` supplies the secret entry for the subscription.
- `src/modules/webhooks/services/index.ts` — exports `webhooksService`, whose `listWebhookEventCatalog` backs the second test.
- `tests/support/setup-test-db.ts`, `tests/support/webhook-events.ts` and `tests/support/callers.ts` — provide `setupTestDb`, `declaredWebhookEvents` and `callerAs`.

## Notes
- The test goes through the real registry indirection rather than calling producers directly.
- The synthetic payloads only need the right shape. Note ids are `'e'`/`'u'` repeated 24 times.
- The first test's delivery query is capped at `limit: 100`.
- The catalogue is scoped to `notes` and `users` only. Events from other modules are not covered here.
>>>>>>> core
