---
source: tests/integration/erased-staff-attribution.test.ts
source_sha256: 19dc64436c0b7dd110921dd4a5956b0017596d5f043e39cc47e1a1a00c0dfa2a
context_sha256: 537b4a370537d83201978f8df74f4b795a79d3ae4b3bf5740b58d96aef47c172
generated_at: 2026-12-14T15:37:31.870651+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/erased-staff-attribution.test.ts

## Purpose
Integration test verifying that erasing a staff account (via the real cascade, triggered through the purge path) leaves the data that person created intact while clearing their id from it. It covers three artifacts: a webhook subscription, a translation, and a purchase hold on a buyer. The header notes this is the same rule as the order timeline's actor.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `beforeEach`: registers the modules `account`, `users`, `orders`, `webhooks` and `locales` through `registerModules`, so the erasure cascade has its handlers wired.
- `afterEach`: calls `resetDomainEvents()` to clear domain event state between tests.
- `describe('erasing a staff account')` with three cases:
  - **Webhook subscription**: created via `webhookSubscriptionRepository.create` with `ownerUserId` set to the staff id and a secret from `mintRingSecret().entry`. After erasure it still exists (`findById` is non-null) and `ownerUserId` is `undefined`.
  - **Translation**: created via `translationRepository.upsertEntityLocale(...)` with `TranslationOrigin.human` and the staff id as translator. After erasure `fields` is still `{ title: 'Hello' }` and `translatedBy` is `undefined`.
  - **Purchase hold**: a hold on a separate buyer user, created with `createPurchaseHold` and `setBy: staff.id`. After erasure `purchaseHoldRepository.findByUserId` returns it with `reason` still `'staff'` and `setBy` `undefined`.

## Relationships
- `@kernel/registry` (`registerModules`) and `@kernel/events` (`resetDomainEvents`) provide module wiring and event cleanup.
- The `account`, `users`, `orders`, `webhooks` and `locales` modules are registered so their erasure handling runs.
- `@modules/webhooks/repository` and `@modules/webhooks/secrets`: used to create the subscription and mint its signing secret, then to read it back.
- `@modules/locales/repository`: creates and reads the translation.
- `@modules/orders/repository` and `@modules/orders/tests/factories`: `purchaseHoldRepository` reads the hold back, and `createPurchaseHold` creates it.
- `@modules/users/tests/factories`: `createUser` (with an optional role such as `'manager'`) and `eraseAsScheduled`, which runs the erasure.
- `@types`: supplies `TranslationOrigin`.
- `@tests/callers`: supplies `TEST_TENANT_ID` for the webhook subscription. The import is `@tests/callers`, and the neighbor listed is `tests/support/callers.ts`.

## Notes
- Staff users are created with the `'manager'` role. The buyer in the hold test is a default user.
- Every assertion checks both halves of the rule: the record is retained, and the person reference is cleared. The cleared field is `undefined`, not null.
