---
source: src/modules/webhooks/tests/integration/event-read-rule.test.ts
source_sha256: b1fb7b8c7119c685b8d20e9c8e4f001437f33a61c267c181abb239fbc23dba12
context_sha256: 0c45dbb07a4f27287e0035e747f09555160a676174a07a05d75b4d1670c9ff45
generated_at: 2026-12-14T14:59:21.609125+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/event-read-rule.test.ts

## Purpose
Integration tests for the webhook "event read rule": a subscription hands an event stream to a machine, so writing one requires the caller to be allowed to read every event it carries. The file exercises every path that could take over a stream the caller may not read: create, update, secret rotation, delivery replay, and the delivery job itself. Narrowing and redirecting a stream, which needs an event a manager may read, is covered in `public-event.test.ts`.

## Key elements
- **Setup**: `setupTestDb()` for the DB; `registerWebhookCatalog(['users'])` in `beforeAll`, reset to `[]` in `afterAll`.
- **`asManager` / `asAdmin`**: service contexts (`{ caller, analyticsConsent: false }`). The manager writes subscriptions but reads no accounts; the admin reads them.
- **`adminSubscription(eventTypes)`**: creates an admin-owned subscription at `https://hooks.example.com/admin` and returns the stored row. It throws if creation is refused.
- **`codeOf(result)`**: extracts the first error code of a refusal, or `undefined` on success.
- **`deliveryOf(subscription, eventType, subjectId?)`**: inserts a pending delivery directly through `webhookDeliveryRepository`.
- **`create` tests**: a manager subscribing to `user.updated` or `*` gets 403 `WEBHOOK_EVENT_READ_REQUIRED`. An admin can subscribe to `*` and gets 201.
- **`update` tests**: a manager changing the url of an admin's `user.updated` stream is refused, and the stored url is unchanged. A description-only update succeeds.
- **`createSecret` tests**: a manager rotating the secret is refused, and the row keeps one secret. `list` reports `actions.createSecret` as `false` for the manager and `true` for the admin.
- **`a delivery` tests**:
  - `replay` by a manager is refused and leaves the status `pending`.
  - An admin sees `subjectId` in both `listDeliveries` and `get`.
  - A manager still gets the delivery, but with `subjectId` omitted, in both the list and `get`.
  - `processDeliveryJob` on a delivery whose event is no longer in the subscription's `eventTypes` marks it `exhausted` with the error `Event no longer matches the subscription filter`.

## Relationships
- `services/subscriptions`: provides `create`, `update`, `createSecret` and `list`, which are the write paths under test.
- `services/deliveries`: provides `get`, `list` (imported as `listDeliveries`) and `replay`.
- `services/attempt`: provides `processDeliveryJob`, which is run directly to check that a delivery is abandoned.
- `services/catalog`: `registerWebhookCatalog` registers the `users` catalog so `user.*` event types are valid.
- `repository`: `webhookSubscriptionRepository` and `webhookDeliveryRepository` seed deliveries and check that stored rows were not changed after a refusal.
- `tests/support/callers` (`callerAs`) builds the manager and admin callers.
- `tests/support/setup-test-db` (`setupTestDb`) sets up the test database.

## Notes
- Refusals are asserted both on the result (`WEBHOOK_EVENT_READ_REQUIRED`) and on the unchanged stored row, so a refusal that still mutated state would fail.
- A manager can still see a delivery without its subject. The subject is withheld rather than the delivery being hidden.
- The delivery job is checked against the subscription's current filter. It does not re-check the read rule.
