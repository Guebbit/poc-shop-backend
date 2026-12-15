---
source: src/modules/webhooks/tests/contract/webhooks.contract.test.ts
source_sha256: 0547706a7798f4ab26f5127d1b658cb36247ebfc5c475efa5d89294ccad8f5e5
context_sha256: 2cd6c2002c1c39af73eb77f475e3fc79c3ba99b6352174b4ea43a584f4f2a3df
generated_at: 2026-12-14T14:58:30.273969+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/contract/webhooks.contract.test.ts

## Purpose
Contract tests for the `/webhooks` admin surface, checked against the bundled `openapi.yaml`. They cover subscriptions CRUD, the delivery log, replay, and the public event catalogue. Requests go through the real HTTP app against a test database, and no deliveries are actually made.

## Key elements
- `setupTestDb()`: called at module level to provision the test database.
- `subscriptionBody(overrides)`: builds a valid subscription payload (`https://example.test/inbox`, `eventTypes: ['user.updated']`). It points at a URL nothing calls.
- `describe` blocks by endpoint (the visible portion covers these):
  - `GET /webhooks/subscriptions`:
    - Lists only the caller's own subscriptions and never exposes `secret` or `newSecret`. Rows carry `secretIds`.
    - Each row carries an `actions` map (`update`, `delete`, `enable`, `disable`, `createSecret`, `deleteSecret`).
    - Sorts newest first by default and by `url` on request. A sort field not in the contract returns 422.
  - `GET /webhooks/subscriptions/:id`:
    - Returns the same shape as a list row.
    - Unknown, malformed, and other-tenant ids all return 404.
  - `POST /webhooks/subscriptions`:
    - Returns 201 with a one-time `whsec_`-prefixed `secret`, `enabled: true`, and `consecutiveFailures: 0`.
    - Plain `http://` URLs and empty `eventTypes` return 422.
    - The subscription cap returns 409 with code `WEBHOOK_SUBSCRIPTION_LIMIT_REACHED`, and a delete frees a slot.
  - `PUT /webhooks/subscriptions/:id`:
    - Replaces the subscription, and an omitted description is cleared.
    - An `enabled` field or a missing required field returns 422.
    - An id outside the admin's reach returns 404.
  - `PATCH /webhooks/subscriptions/:id`:
    - Leaves omitted fields unchanged.
    - An `enabled` field returns 422.
    - An unreachable id returns 404.

## Relationships
- `tests/support/contract.ts` (`@tests/contract`): imported for its side effects, which presumably wire up the OpenAPI contract checking.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.
- `tests/support/http.ts`: provides `api()` (the request client) and `authenticateAsRole('admin')` (returns a `bearer` token).
- `tests/support/environment.ts`: `setEnvironment` sets `NODE_WEBHOOK_SUBSCRIPTION_CAP` for the cap test.
- `src/modules/webhooks/repository.ts`: imports `webhookSubscriptionRepository`, used to seed a subscription for another tenant, and `webhookDeliveryRepository`.
- `src/infrastructure/adapters/ssrf-exemptions.ts`: `registerSsrfExemptOrigin` and `clearSsrfExemptOrigins` are imported. They are not used in the visible portion, so they probably serve the later delivery and replay tests.
- `tests/support/webhook-events.ts`: `declaredWebhookEvents` is imported, likely for the event catalogue tests.
- `tests/support/api.ts`: a graph neighbor, but not directly imported in the visible portion.
- `node:dns/promises` (`resolve4`) and `Types` from `mongoose` are also imported.

## Notes
- Tenant isolation is tested by inserting a foreign-tenant subscription straight through the repository. The API returns 404 for it, the same as for an unknown id.
- `enabled` cannot be set through PUT or PATCH, because enabling and disabling have their own endpoints.
