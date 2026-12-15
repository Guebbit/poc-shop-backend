---
source: tests/integration/ops-webhook-retry-job-shop.test.ts
source_sha256: 179190d11d6aa1000b703cba13926d1a3df2edb887b869a214e18c0ddeffdd6b
context_sha256: 3c3774ed42ebac6fc36877c179d8252f6b3cb3f0c405fda090e8684d5e4ea5d7
generated_at: 2026-12-14T15:44:49.446269+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/ops-webhook-retry-job-shop.test.ts

## Purpose
Integration test that runs the webhook retry sweep the way `npm run job` does (via the ops job runner) and checks that when the sweep's inline send auto-disables a subscription, staff receive a notification. It lives in its own file because the notice belongs to the notifications module, and a test tier without the shop should not include a test that imports a shop module. The auto-disable behavior itself is covered by `ops-webhook-retry-job.test.ts`.

## Key elements
- **Mocks**
  - `publishToQueue` (`@infrastructure/adapters/queue`) resolves `false`, simulating no broker, so the sweep sends the row itself.
  - `deliverWebhook` (`@modules/webhooks/transport/webhook-delivery`) always resolves `{ success: false, error: 'HTTP 500' }`, so the subscriber's endpoint always fails.
  - Both mocks spread `jest.requireActual` and override only the one function.
- **Setup/teardown**
  - `setupTestDb()` sets up the test database.
  - `resetDomainEvents()` runs in `beforeEach` and `afterEach`, so only the runner's own preparation wires the listeners.
- **Test: "tells the staff when its inline send auto-disables a subscription"**
  1. Takes the first job from `webhooksJobs`.
  2. Creates a manager user (`manager@example.com`, authenticator enabled) with `createUser`.
  3. Calls `armAutoDisable()`.
  4. Calls `prepareJob()`, then `runJobWork(job)`.
  5. Lists notifications visible to the manager through `notificationsService.listVisible`. The caller is built with `asRole('manager', ...)`, `DEPLOYMENT_TENANT_ID`, and `callerInScope(..., 'tenant')`.
  6. Expects the items' codes to contain `notifications.staff.webhook-disabled`.

## Relationships
- `scripts/ops/prepare-job.ts`: provides `prepareJob` and `runJobWork`, which stand in for the `npm run job` flow. Preparation is what wires the event listeners.
- `src/modules/webhooks/jobs.ts`: provides `webhooksJobs`; the test runs its first job.
- `src/modules/notifications/services/index.ts`: provides `notificationsService`, whose `listVisible` is used to read the resulting notification.
- `tests/support/webhook-auto-disable.ts`: `armAutoDisable` sets up the scenario in which the send auto-disables the subscription.
- `tests/support/setup-test-db.ts` and `tests/support/callers.ts`: provide the DB setup and the `asRole` caller helper.
- `src/modules/users/tests/factories.ts`: `createUser` creates the manager.
- `src/kernel/access/tenant.ts`, `src/kernel/permissions.ts`: provide `DEPLOYMENT_TENANT_ID` and `callerInScope` for building the tenant-scoped caller.
- `src/kernel/events.ts`: `resetDomainEvents` clears listeners between tests.

## Notes
- The test relies on `prepareJob()` to register the event listeners, so the per-test reset is what makes the assertion meaningful. Nothing else wires the staff notice.
- The file's header says the auto-disable itself is tested in `ops-webhook-retry-job.test.ts`. This file covers only the staff notification.
