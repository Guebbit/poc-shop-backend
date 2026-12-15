---
source: src/modules/webhooks/tests/integration/subscriptions.test.ts
source_sha256: 3f9d7616c8ebfab954bb43b0df69e44328eb7cd9ba86c0d69c5def060c97cb01
context_sha256: 5cf9708fbde63589d0fe8b033ff8d2decec8891d96df02f7a32a7816489d1199
generated_at: 2026-12-14T15:00:34.654903+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/subscriptions.test.ts

## Purpose
Integration tests for `create` in `src/modules/webhooks/services/subscriptions.ts`, run against a real test database. The main test covers the subscription cap's race guard. `create` checks the tenant's count before inserting, then re-checks by insertion rank afterwards. A mocked repository can't reproduce two writers landing at the same instant, so this suite exercises that second check directly. It also verifies how the creating caller's id is stored as the subscription owner.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `context`: a manager caller (`callerAs('manager')`) with `analyticsConsent: false`, shared by the cap tests.
- `subscriptionBody(url)`: builds a `CreateWebhookSubscriptionRequest` with the given url and `eventTypes: ['*']`.
- `describe('create — the subscription cap boundary')`: sets `NODE_WEBHOOK_SUBSCRIPTION_CAP` to `'1'` in `beforeEach`. It then fires two `create` calls with `Promise.all` and asserts:
  - Exactly one succeeds and one is rejected.
  - The rejection has status 409 and error code `WEBHOOK_SUBSCRIPTION_LIMIT_REACHED`, with the message "This organisation has reached its webhook subscription limit."
  - Only one row remains stored for `TEST_TENANT_ID`, which shows the loser's row was rolled back.
- `describe('create — captures the owner id')`:
  - A test with a real user created via `createUser` checks that `ownerUserId` is persisted as `String(user._id)`. It also checks that `toJSON()` omits `ownerUserId`.
  - A test with the default stub caller checks that the id `'test-user'` (not a real ObjectId) is stored as-is, with no lookup at creation.

## Relationships
- `src/modules/webhooks/services/subscriptions.ts`: the unit under test (`create`).
- `src/modules/webhooks/repository.ts`: `webhookSubscriptionRepository` is used to inspect persisted state directly after `create` runs.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.
- `tests/support/callers.ts`: provides `callerAs` and `TEST_TENANT_ID`.
- `tests/support/environment.ts`: provides `setEnvironment`, used to set the cap.
- `src/modules/users/tests/factories.ts`: provides `createUser` for the owner-id test.
- `src/types/index.ts`: provides the `CreateWebhookSubscriptionRequest` type, imported as `@types`.

## Notes
- The race test relies on the cap being set to 1. With a count-then-insert pre-check alone, both calls would read `0` and both would succeed.
- Results are a discriminated `success` union. The tests use explicit `throw` guards for type narrowing after asserting the outcome.
- `ownerUserId` is deliberately not exposed on the wire. The test comments attribute this to `applyWebhookSubscriptionTransform` in `model.ts`.
