---
source: src/modules/account/tests/integration/consent-withdrawal.test.ts
source_sha256: 24d0307dd9fcab711d03c0ad4aafb17895f92405901be4b245c6d2ef82b979c1
context_sha256: cbf53479f251174909cd0c6f1d77ace601d1fbecad1f9db1d47837dd1521a6c2
generated_at: 2026-12-14T11:47:09.919449+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/consent-withdrawal.test.ts

## Purpose
Integration tests for the `account.analytics_consent_withdrawn` outbox event. They check that the event is written together with the profile save whenever an analytics-consent answer becomes a "no", and that the analytics provider then forgets the account id. PostHog is never called. `forget` is spied on the resolved provider.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `withdrawnRows()`: returns the plain (`lean`) outbox rows named `account.analytics_consent_withdrawn`.
- `accountWith(consent, slug)`: creates a user via `createUser`. When `consent` is `undefined` it sets no consent fields, meaning "never answered". Otherwise it sets `analyticsConsent` and `analyticsConsentAt`.
- `afterEach`: restores all Jest mocks and calls `resetDomainEvents()`.
- Test cases, all driven through `accountService.updateProfile(...)` with `testCallerContext`:
  - One outbox row, with `aggregateId` and `payload.userId` equal to the user id, is written for `true → false`.
  - One row is also written for a first "no" from an account that never answered.
  - No row is written for `false → true`, `true → true`, `false → false` or `undefined → true`. This is a parameterized `it.each`.
  - No row is written when an edit leaves consent alone (only `username` changes).
  - The provider's `forget` is called exactly once with the user id. The test wires domain events, calls `accountModule.subscribe()` and awaits `settleOutboxNudges()`.
  - When `forget` rejects, `updateProfile` still succeeds and the row stays `status: 'pending'` with `attempts: 1`, so the deletion is retried.

## Relationships
- `tests/support/setup-test-db.ts`: provides the DB lifecycle via `setupTestDb`.
- `tests/support/callers.ts`: supplies `testCallerContext`.
- `src/modules/users/tests/factories.ts`: `createUser` builds the fixtures.
- `src/modules/account/services/index.ts`: exports `accountService`, whose `updateProfile` is the code under test.
- `src/modules/account/module.ts`: its default export `accountModule` is used; the tests call `subscribe()` on it to register the account module's event handlers. The handler that calls the provider is not visible in this file.
- `src/kernel/outbox.ts`: `outboxEventModel` is used to read the rows. `settleOutboxNudges` waits for outbox processing to finish.
- `src/kernel/events.ts`: `markDomainEventsWired`, `onDomainEvent` and `resetDomainEvents` control the event bus.
- `src/infrastructure/observability/analytics/index.ts`: `resolveAnalyticsProvider()` returns the provider whose `forget` is spied on.

## Notes
- The row-writing tests do not wire domain events or subscribe the module. Only the two provider tests call `markDomainEventsWired()` and `accountModule.subscribe()`.
- The failure test registers an unrelated no-op listener with `onDomainEvent`. This shows that the failure comes from the provider and not from the event bus.
- Each `accountWith` call uses a unique slug for the email and username. The parameterized test builds the slug from the before and after values.
