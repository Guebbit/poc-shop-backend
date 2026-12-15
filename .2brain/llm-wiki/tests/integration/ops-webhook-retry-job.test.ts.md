---
source: tests/integration/ops-webhook-retry-job.test.ts
source_sha256: 6bd4b7e02a0b86d2b6f0fa5ea69ee31a2d3c8cf7b9e1970a8a360f0223263ac1
context_sha256: e8255737fbd4668529d36b3ce694a123aece41d1077489b709eb7655056b6e4e
generated_at: 2026-12-14T15:44:55.847008+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/ops-webhook-retry-job.test.ts

## Purpose
Integration test that runs the webhook retry sweep the way `npm run job` does: the test registers nothing itself, and only what `prepareJob` installs and `runJobWork` settles takes effect. With no broker, the sweep sends inline and auto-disables a subscription whose retry chain is exhausted. Who gets notified about the auto-disable is covered by the separate `ops-webhook-retry-job-shop.test.ts`.

## Key elements
- **Module mocks**
  - `publishToQueue` (from `@infrastructure/adapters/queue`) always resolves `false`, simulating no broker so the sweep sends the row itself.
  - `deliverWebhook` (from `@modules/webhooks/transport/webhook-delivery`) always resolves `{ success: false, error: 'HTTP 500' }`, so the subscriber's endpoint always fails.
  - Both mocks spread the actual module and override only these functions.
- **`setupTestDb()`**: sets up the test database.
- **`beforeEach` / `afterEach`**: call `resetDomainEvents()` so only the runner's own preparation can wire listeners.
- **Test: "auto-disables a subscription whose last chain failed"**
  - Takes the first job from `webhooksJobs`.
  - Calls `armAutoDisable()` to get a `subscriptionId`.
  - Runs `prepareJob()` and then `runJobWork(job)`.
  - Asserts the subscription's `autoDisabledAt` is a `Date`, read via `webhookSubscriptionRepository.findById`.

## Relationships
- `scripts/ops/prepare-job.ts`: provides `prepareJob` and `runJobWork`, the job-runner entry points under test.
- `src/modules/webhooks/jobs.ts`: supplies `webhooksJobs`; the first entry is the sweep job executed.
- `src/modules/webhooks/repository.ts`: `webhookSubscriptionRepository` is used to read the subscription back and check `autoDisabledAt`.
- `src/kernel/events.ts`: `resetDomainEvents` clears listeners before and after each test.
- `tests/support/setup-test-db.ts`: `setupTestDb` provides the database lifecycle.
- `tests/support/webhook-auto-disable.ts`: `armAutoDisable` arranges the subscription state and returns its id.

## Notes
- The test depends on the job being picked as the first element (`const [job] = webhooksJobs`), so reordering that array changes what runs.
- Resetting the domain events is deliberate: if the auto-disable listener is wired, it must come from `prepareJob`, not from test setup.
