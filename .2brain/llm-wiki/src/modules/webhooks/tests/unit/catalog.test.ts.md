---
source: src/modules/webhooks/tests/unit/catalog.test.ts
source_sha256: f15f6f7a42dfc420df253073f57a0316113a61e386b2fe7279bb89b2d7c1a335
context_sha256: 9774df6389c8234b5e9ee4e876eae56c3435d427e04601b5052556a51bdeef3a
generated_at: 2026-12-14T15:01:10.812207+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/unit/catalog.test.ts

## Purpose
Unit tests for the webhook event catalogue in `services/catalog`. They check that the catalogue lists only the events of registered modules (read from each module's own `asyncapi.webhooks.yaml` fragment), that subscribe-time validation refuses unlisted events, that per-caller read rules are applied, and that a channel without a usable `x-read-rule` fails at boot.

## Key elements
- `listedNames()` — helper returning the sorted event names that `listWebhookEventCatalog` shows to an `admin` caller.
- `flagsOf(role)` — helper mapping event name to `actions.subscribe` for a given persona.
- `describe('registerWebhookCatalog')` — covers:
  - an empty catalogue before registration;
  - listing only the events of the given modules, compared against `declaredWebhookEvents`;
  - skipping a registered module with no fragment (`webhooks`);
  - carrying channel descriptions through, e.g. `user.erased` → `{ name, description, actions: { subscribe: true } }`.
- `describe('unknownEventTypes')` — with `users` registered:
  - `*` and listed names are accepted;
  - unknown names are returned once each, in request order;
  - events of unregistered modules (`note.published`) are refused.
- `describe('read rules')` — `manager` gets `subscribe: false` for the `users` events, while `support` (which reads accounts through `UserDisplay` without being superuser) gets `true`. `unreadableEventTypes` returns the unreadable names, `*` expands to every listed event, and a `customer` does not pass as staff.
- `describe('registerWebhookCatalog — a channel without a usable x-read-rule')` — a parameterized test (`it.each`) asserting that `registerWebhookCatalog(['users'])` throws an error mentioning `thing.happened` for three cases: a missing rule, an undeclared rule (`nothing:Here`), and an own-rows rule (`read:Order`).

## Relationships
- `src/modules/webhooks/services/catalog.ts` — the module under test. Its exports used here are `registerWebhookCatalog`, `listWebhookEventCatalog`, `unknownEventTypes` and `unreadableEventTypes`.
- `tests/support/callers.ts` — provides `callerAs(role)`, which supplies the `admin`, `manager`, `support` and `customer` personas.
- `tests/support/webhook-events.ts` — provides `declaredWebhookEvents(modules)`, the expected event names that the catalogue is compared against.

## Notes
- The catalogue is module-level state. Every `describe` block resets it with `registerWebhookCatalog([])` in `afterEach`.
- The boot-failure test mocks `fs.existsSync` and `fs.readFileSync` with `jest.spyOn`. Only paths ending in `asyncapi.webhooks.yaml` return the fake fragment. Every other read passes through to the real `readFileSync`, because Jest uses that function for its transform and source-map cache. `jest.restoreAllMocks()` runs in `afterEach`.
- Some assertions depend on the real `users` fragment: its events are `user.erased` and `user.updated`, and both names start with `user.`.
