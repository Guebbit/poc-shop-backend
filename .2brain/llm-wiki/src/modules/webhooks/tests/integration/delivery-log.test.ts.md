---
source: src/modules/webhooks/tests/integration/delivery-log.test.ts
source_sha256: f57b234637d7ffff113634e00c20b8857756c417c5c6de1731b06f2b1f7fc74a
context_sha256: 4cd2fd82982a44e3951a40c30e6ef3f4e33d7fafc99c7c5d7c89c91229879301
generated_at: 2026-12-14T14:58:51.935704+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/delivery-log.test.ts

## Purpose
Integration tests, run against a real database, for the webhook delivery log's read path (`list`) and the refusal cases of `replay`. They check that the log is scoped to the caller's tenant, can be narrowed by subscription and status, and that a replay with nothing to re-send returns 404 without modifying the delivery.

## Key elements
- `setupTestDb()` — called at module level to provision the test database.
- `context` — a service context with a `manager`-role caller and `analyticsConsent: false`.
- `subscriptionIn(tenant)` — helper that creates a subscription (URL `https://hooks.example.com/a`, event types `['*']`, one secret from `mintRingSecret().entry`) in the given tenant.
- `deliveryFor(subscriptionId, tenant, status?, eventId?)` — helper that creates an `order.paid` delivery, attempt 1, `pending` by default, with a random event id unless one is given.
- `describe('listing the delivery log')`:
  - Only the caller's tenant's deliveries are listed.
  - `subscriptionId` and `status` filters narrow the results.
- `describe('a replay with nothing to re-send')` — each case expects `replay` to return `status` 404:
  - The delivery id is unknown.
  - The delivery belongs to another tenant.
  - The subscription has been deleted. In this case the error message is `The subscription for this delivery no longer exists.` and the delivery keeps its `succeeded` status.

## Relationships
- `../../services/deliveries` — provides `list` and `replay`, the functions under test.
- `../../repository` — `webhookSubscriptionRepository` and `webhookDeliveryRepository` seed the data. The delivery repository's `findById` also reads the row back after a replay. The subscription repository's `deleteOne` removes the subscription.
- `../../model` — supplies the `WebhookSubscriptionDocument` type, used for the `_id` type of `deliveryFor`'s `subscriptionId` parameter.
- `../../secrets` — `mintRingSecret` produces the secret entry for seeded subscriptions.
- `tests/support/callers` (`@tests/callers`) — `callerAs` builds the manager caller. `TEST_TENANT_ID` is the caller's tenant.
- `tests/support/setup-test-db` (`@tests/setup-test-db`) — `setupTestDb` sets up the database.

## Notes
- The other tenant is the literal `'another-tenant'`, which is used to check isolation.
- The assertions on a failed replay narrow the result with `!result.success && ...`, so they depend on the result being a success/failure union with `status` and `errors`.
- The ordering of `list` results isn't asserted. The subscription-filter test sorts ids with `toSorted()` before comparing.
