---
source: tests/cross-cutting/webhook-event-producers-core.test.ts
source_sha256: ac3122857ecd9bcaf2d16a0de433fce4d6347fa4ecdf95e7b9ec385266494518
context_sha256: 1e5ddbc1a6d4e2aaddf5472e687a313bbc7e0e0e2540bd1cf700dd118216203d
generated_at: 2026-12-19T12:34:02.364551+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/webhook-event-producers-core.test.ts

## Purpose
A cross-cutting test that checks the core modules' webhook events in both directions. Every event declared in the `users` and `notes` modules' `asyncapi.webhooks.yaml` must have a real producer. Nothing the `webhooks` subscriber fans out may name an event the catalogue doesn't declare. It is the core counterpart of `webhook-event-producers.test.ts`, which covers the shop's orders, payments and returns.

## Key elements
- `REGISTERED_OWNERS` — `['notes', 'users']`, the modules whose declared events must fire.
- `declaredCatalog()` — returns the declared webhook event names for those owners, via `declaredWebhookEvents`.
- `createCatchAllSubscription()` — creates a webhook subscription for tenant `default` with `eventTypes: ['*']` and a secret from `mintRingSecret()`. Any producer's fan-out therefore reaches it.
- Test 1, "every declared event is produced, and nothing else is":
  - Creates the catch-all subscription.
  - Emits `USER_ERASED`, `USER_PROFILE_CHANGED` and `NOTE_PUBLISHED` with synthetic payloads.
  - Reads back the `eventType` of every delivery row.
  - Asserts that the sorted set of produced types equals the sorted declared catalogue.
- Test 2: asserts that `webhooksService.listWebhookEventCatalog(callerAs('admin'))`, which backs `GET /webhooks/events`, lists exactly the declared names.
- `beforeEach` registers `[noteModule, usersModule, webhooksModule]`. `afterEach` calls `resetDomainEvents()`.

## Relationships
- `src/kernel/registry.ts` (`registerModules`) and the `onRegistered` hook in `src/modules/webhooks/module.ts` are the real indirection under test. The hook resolves each module's `publicEvents` from the registry and subscribes to them.
- `src/kernel/events.ts` provides `emitDomainEvent` to drive events and `resetDomainEvents` for cleanup.
- `src/modules/users/index.ts` and `src/modules/notes/index.ts` supply the event constants (`USER_ERASED`, `USER_PROFILE_CHANGED`, `NOTE_PUBLISHED`). `src/modules/users/module.ts` and `src/modules/notes/module.ts` supply the module definitions.
- `src/modules/webhooks/repository.ts` supplies the subscription and delivery repositories. `src/modules/webhooks/secrets.ts` supplies `mintRingSecret`. `src/modules/webhooks/services/index.ts` supplies the catalogue listing.
- `tests/support/setup-test-db.ts` (`setupTestDb`), `tests/support/webhook-events.ts` (`declaredWebhookEvents`) and `tests/support/callers.ts` (`callerAs`) are shared test helpers.

## Notes
- All three owner modules must be registered, not just `webhooksModule`, because the webhooks hook subscribes to the owners' `publicEvents`.
- The payloads are synthetic. `SOME_ID` is a valid-shaped Mongo id, and the note payload uses repeated characters for its ids. Only the payload shape matters, not real data.
- The comparison is on the set of event types, so duplicate deliveries of one type don't affect the result. The delivery query is capped at `limit: 100`.
- If a new core event is declared in a fragment, this test fails until the test emits it and a producer exists.
