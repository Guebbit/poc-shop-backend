---
source: tests/cross-cutting/webhook-event-producers-core.test.ts
source_sha256: ac3122857ecd9bcaf2d16a0de433fce4d6347fa4ecdf95e7b9ec385266494518
context_sha256: 1e5ddbc1a6d4e2aaddf5472e687a313bbc7e0e0e2540bd1cf700dd118216203d
generated_at: 2026-12-14T15:31:35.841977+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/webhook-event-producers-core.test.ts

## Purpose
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
