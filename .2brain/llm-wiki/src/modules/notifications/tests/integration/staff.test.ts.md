---
source: src/modules/notifications/tests/integration/staff.test.ts
source_sha256: e94cee7d32020541ee7db5d45aa5d1f05c17439c40699fbf841d2be40a92daa1
context_sha256: c22bcc239244755bfff0e99cdd4a1d096bb7061524f05185eab24b951f212e97
generated_at: 2026-12-14T13:11:11.081176+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/tests/integration/staff.test.ts

## Purpose
Integration test for staff "work notices" in the notifications module. It registers the real modules (`registerModules(enabledModules)`) and emits domain events at one end. It then reads each member's notification "bell" through `notificationsService` at the other end. It covers who gets notified, deduplication on redelivery, mail behavior, retention, the data export, and role- and tenant-based visibility.

## Key elements
- **`mockEnqueueEmail`**: `jest.mock` replaces `@infrastructure/adapters/mailer`, so the tests assert on the mail queue and not on email content. It is reset in `beforeEach`.
- **`setupTestDb()`**: sets up the test database. `beforeEach` and `afterEach` also call `resetDomainEvents()`, and `beforeEach` re-registers the modules.
- **`staff(role, email, locale)`**: creates a user with the given role and `authenticatorEnabledAt` set. Such a user counts as an account that "can act".
- **`readerAs(role, userId)`**: builds a tenant-scoped caller in `DEPLOYMENT_TENANT_ID` with `callerInScope(asRole(...))`.
- **`bellOf(role, userId)`**: returns the `items` from `notificationsService.listVisible` for that reader.
- **`disabled(subscriptionId, disabledAt)`**: builds the payload for a `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` event.
- **Test groups:**
  - **Webhook auto-disabled:**
    - Managers get a `notifications.staff.webhook-disabled` notice, with `audience: 'staff'` and `params.subscriptionId`.
    - Moderators get none, and no mail is enqueued.
    - Repeated delivery of the same event creates one notice. A later `disabledAt` creates a new one.
    - Accounts without an authenticator app, and banned (`active: false`) accounts, get nothing.
  - **Outbox event dead (`OUTBOX_EVENT_DEAD`):**
    - Only admins are told. Notices are deduplicated per `eventId`, and the severity is `error`.
    - The notice code is `notifications.staff.outbox-dead`.
  - **Visibility follows the reader's current role:**
    - Reading as `support` hides the notice from the list, and `get` returns status 404.
    - A reader in another tenant sees nothing.
    - Staff notices and the user's own (`audience: 'own'`) notices appear in one list, newest first.
  - **Retention:**
    - `NODE_NOTIFICATIONS_STAFF_MAX_PER_USER=2` caps the staff notices at 2 without affecting the `own` one.
    - `NODE_NOTIFICATIONS_STAFF_TTL_DAYS=10` sets `expiresAt` about 10 days out.
    - Both are set through `withEnvironmentOverrides`.
  - **Data export:** `listStaffNotices` returns only `{ code, createdAt }`. `list(userId)` returns no staff notices.

## Relationships
- **`@kernel/events`**: provides `emitDomainEvent` and `resetDomainEvents`. These drive the tests.
- **`@kernel/registry`** and **`src/modules.ts`**: `registerModules(enabledModules)` wires the real module set.
- **`@modules/webhooks`** and **`@kernel/outbox`**: export the event names `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` and `OUTBOX_EVENT_DEAD`.
- **`@kernel/permissions`** and **`@kernel/access/tenant`**: `callerInScope` and `DEPLOYMENT_TENANT_ID` define the reader scope.
- **`tests/support/callers.ts`**: `asRole` supplies the base caller.
- **`@modules/notifications/services`** and **`model`**: `notificationsService` is the system under test. `notificationModel` is queried directly for counts and stored records.
- **`@infrastructure/adapters/mailer`**: `enqueueEmail` is mocked.
- **Factories**: `users/tests/factories` provides `createUser`. `notifications/tests/factories` provides `createNotification`.
- **`@domain-primitives/time`**: `DAY_MS` is used in the TTL assertion.

## Notes
- Every fixture user is created through `staff()`, which sets `authenticatorEnabledAt`. Only the "cannot act" test calls `createUser` directly, to omit it or set `active: false`.
- Role checks are made at read time, not at write time. The same stored notice becomes invisible when read as a different role.
- The retention test asserts a life of just over 9.9 and at most 10 days, so it depends on the real clock.
