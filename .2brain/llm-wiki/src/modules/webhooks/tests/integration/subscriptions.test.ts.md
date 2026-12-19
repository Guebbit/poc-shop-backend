---
source: src/modules/webhooks/tests/integration/subscriptions.test.ts
generated_at: 2026-12-19T12:27:36.045628+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/subscriptions.test.ts

## Purpose
Integration tests for `create` in `src/modules/webhooks/services/subscriptions.ts`, run against a real test database. The main test covers the subscription cap's race guard: `create` checks the tenant's count before inserting, then re-checks by insertion rank afterward. A mocked repository can't reproduce two writers landing at the same moment, so this suite exercises that second check. It also verifies that the creating caller's id is stored as the subscription owner.

## Key elements
- `setupTestDb()` is called at module level and provides the database lifecycle.
- `context` is a shared manager caller with `analyticsConsent: false`.
- `subscriptionBody(url)` builds a valid `CreateWebhookSubscriptionRequest` that subscribes to `['*']`.
- `describe('create — the subscription cap boundary')` sets `NODE_WEBHOOK_SUBSCRIPTION_CAP` to `'1'` in `beforeEach`. Its one test fires two `create` calls through `Promise.all` and asserts:
  - exactly one succeeds and one is rejected;
  - the rejection has status `409` and error code `WEBHOOK_SUBSCRIPTION_LIMIT_REACHED`, with the message "This organisation has reached its webhook subscription limit.";
  - only one row remains in the repository afterwards, so the loser's rollback really deletes its row.
- `describe('create — captures the owner id')` has two tests:
  - A real user from `createUser` is the caller. The stored `ownerUserId` equals the user's `_id`, and `toJSON()` omits `ownerUserId`.
  - The default stub caller (`'test-user'`, not a real ObjectId) is stored as-is, because creation does no lookup of the owner.

## Relationships
- Calls `create` from `src/modules/webhooks/services/subscriptions.ts`, the code under test.
- Uses `webhookSubscriptionRepository` (`search`, `findById`) from `src/modules/webhooks/repository.ts` to inspect persisted rows.
- Uses `callerAs` and `TEST_TENANT_ID` from `tests/support/callers.ts` to build callers and scope the tenant query.
- Uses `setEnvironment` from `tests/support/environment.ts` to set the cap.
- Uses `setupTestDb` from `tests/support/setup-test-db.ts` for the test database.
- Uses `createUser` from `src/modules/users/tests/factories.ts` to create a real owner.
- Imports the `CreateWebhookSubscriptionRequest` type from `src/types/index.ts`.

## Notes
- Results are a discriminated union (`success`, then `status`/`errors` or `data`). The tests narrow it with `if (...) throw new Error('unreachable ...')` guards.
- The comments say `applyWebhookSubscriptionTransform` (in the webhooks module's `model.ts`, referenced as `../../model.ts`) strips `ownerUserId` from the wire output.
- A comment says the non-ObjectId owner id is harmless because nothing resolves it.
