---
source: src/modules/notifications/tests/integration/task-overdue.test.ts
source_sha256: 703b7b4ddeaf74d89d35d9c54a53ec7c31f05a13d6257eee4919f4e7fd5453ef
context_sha256: aec6a31428a66faa9ccced3f3fb33703468a228aeef40dd90359f76a02f22026
generated_at: 2026-12-14T13:12:02.667372+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/tests/integration/task-overdue.test.ts

## Purpose
Integration test for the overdue-task reminder. It drives the flow as production does: a task is opened and alerted, its due date is backdated, and the tasks sweep (`taskService.remindOverdue()`) runs. It checks that the reminder reaches the same people as the opener (bell and mail), is sent once, is never sent for a closed task, and falls back as the opener does when nobody can be told.

## Key elements
- **Mailer mock**: `@infrastructure/adapters/mailer` is replaced with a `jest.fn()` for `enqueueEmail` (`mockEnqueueEmail`). The tests assert on the mail enqueued, not on delivered copy.
- **`beforeEach`/`afterEach`**: reset the mock, set `NODE_SUPPORT_EMAIL` to `desk@example.com`, reset domain events, and call `registerModules(enabledModules)`. `afterEach` resets domain events again. `setupTestDb()` provides the database.
- **`staff(role, email)`**: creates a user with the given role and an authenticator app enabled (`authenticatorEnabledAt`). Only such users count as people who can be told.
- **`overdueBellOf(role, userId)`**: lists the visible notifications for a user, scoped to the deployment tenant. It keeps only items with code `notifications.staff.task-overdue`.
- **`overdueMails()`**: enqueued `notifications.staff-notice` mails whose subject starts with `Overdue`.
- **`mailboxMails()`**: enqueued `tasks.contact` mails, which go to the support mailbox.
- **`overdueContact()`**: creates a contact task through `taskService.create`, settles the outbox, backdates its due date, and clears the mail log. It returns the task.
- **Contact-task cases**:
  - Support staff get one bell item, and the manager gets none. No per-person mail is sent. The support mailbox gets one reminder with `replyTo` set to the contact's address and a `[#<last 8 of id>]` subject tag. This holds when the sweep runs twice.
  - Delivering the `onTaskOverdue` event twice still produces one bell item.
  - A task closed before the sweep produces no bell item and no mail.
  - When the only support user has no authenticator, the reminder falls back to the mailbox. Its subject matches `/^Overdue contact request/`.
- **System-task cases**:
  - A system task (`createSystemTask`, kind `export_failed`) notifies only the holder of its own set. Here that is the moderator, who gets a bell item and a mail. Support gets neither.
  - When nobody holds the set, nothing is enqueued, and `remindOverdue()` resolves to `1`.

## Relationships
- **`@modules/tasks`** (`taskService`) and **`@modules/tasks/tests/factories`** (`createSystemTask`, `backdateDue`, `closeDirectly`): create, age, and close tasks, and run the sweep.
- **`@modules/notifications/services`** (`notificationsService`): `listVisible` reads the bell, and `onTaskOverdue` is called directly in the idempotency test.
- **`@kernel/outbox`** (`settleOutboxNudges`): flushes outbox-delivered notices before assertions.
- **`@kernel/events`** (`resetDomainEvents`) and **`@kernel/registry`** with **`src/modules.ts`** (`registerModules(enabledModules)`): wire the real modules' event handlers for each test.
- **`@kernel/permissions`** (`callerInScope`) and **`@kernel/access/tenant`** (`DEPLOYMENT_TENANT_ID`): build the tenant-scoped caller for the bell lookup.
- **`@infrastructure/adapters/mailer`**: mocked, as described above.
- **`@modules/users/tests/factories`** (`createUser`), **`@tests/callers`** (`asRole`), **`@tests/environment`** (`setEnvironment`), and **`@tests/setup-test-db`** (`setupTestDb`): test support for users, callers, environment variables, and the database.

## Notes
- The tests use real module registration, so they cover the actual event-to-notification wiring. Only the mail queue is mocked.
- After `overdueContact()` and in the system-task tests, `mockEnqueueEmail.mockClear()` removes the opener's mail. Later assertions therefore cover only the reminder.
- The system-task fallback differs from the contact-task one. A contact task falls back to the support mailbox, but a system task has no main mailbox and sends nothing.
