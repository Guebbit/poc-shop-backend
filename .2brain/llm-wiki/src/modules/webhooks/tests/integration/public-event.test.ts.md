---
source: src/modules/webhooks/tests/integration/public-event.test.ts
source_sha256: 0c71889c5dad49ae790b53e35d8f875b773d043f2767a4ef86eb9847720d20af
context_sha256: abdee05112629e6a69e20fcdbb85baf063bc06b1c3f356a3572a7207d242c4e1
generated_at: 2026-12-14T14:59:48.290035+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/public-event.test.ts

## Purpose
Integration tests for webhook "public events" (`x-read-rule: public`), the events a caller with no account read rule may subscribe to. The `note` module declares the only one (`note.published`), so these cases live in a separate file gated by `// requires-module: notes`. The read-rule tests in `event-read-rule.test.ts` and `catalog.test.ts` cover only account events.

## Key elements
- `setupTestDb()` – sets up the test database for the suite.
- `beforeAll` / `afterAll` – register the webhook catalog with `['users', 'notes']`, then reset it to `[]`.
- `asManager` – context with `callerAs('manager')` and `analyticsConsent: false`. The manager writes subscriptions but reads no accounts.
- `asAdmin` – context with `callerAs('admin')` and `analyticsConsent: false`.
- Test cases in `describe('a public event')`:
  - The catalog flags `note.published` as subscribable for a manager and `user.updated` as not.
  - A manager can create a subscription to `note.published` (success, status 201).
  - A manager listing deliveries sees `subjectId` (`note-3`) on a `note.published` delivery. The delivery is seeded directly through the repository.
  - A manager cannot update an admin's `*` subscription to narrow it to `note.published` and change its URL in one call. The update fails with `WEBHOOK_EVENT_READ_REQUIRED`, and the stored `eventTypes` stay `['*']`.

## Relationships
- `src/modules/webhooks/services/catalog.ts`: provides `registerWebhookCatalog` (suite setup and teardown) and `listWebhookEventCatalog` (the subscribe-flag check).
- `src/modules/webhooks/services/subscriptions.ts`: `create` and `update` are the operations under test.
- `src/modules/webhooks/services/deliveries.ts`: `list` (imported as `listDeliveries`) is the operation under test for the subject check.
- `src/modules/webhooks/repository.ts`: exports `webhookDeliveryRepository` and `webhookSubscriptionRepository`. The tests use the former to seed a pending delivery and the latter to confirm the subscription was not modified.
- `tests/support/callers.ts`: `callerAs` builds the manager and admin callers.
- `tests/support/setup-test-db.ts`: `setupTestDb` provides the database.

## Notes
- The file only runs where the `notes` module is present (`requires-module: notes`).
- Tests that need an existing subscription throw `setup failed: create was refused` if `create` doesn't succeed, which separates setup failures from assertion failures.
- The last test covers a privilege-escalation scenario. A manager could otherwise narrow an admin's `*` subscription to a public event, which they may read, and redirect it to another URL in the same update. The test asserts the update is rejected and the subscription is left unchanged.
