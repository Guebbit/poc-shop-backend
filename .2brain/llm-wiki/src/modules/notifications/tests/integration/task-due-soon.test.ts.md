---
source: src/modules/notifications/tests/integration/task-due-soon.test.ts
source_sha256: 0fd8f45995860ed6c2ccfd5092f59679f240ab6fc1d6b7a5c0569e82bb6db0f9
context_sha256: aec6a31428a66faa9ccced3f3fb33703468a228aeef40dd90359f76a02f22026
generated_at: 2026-12-14T13:11:52.077910+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/tests/integration/task-due-soon.test.ts

## Purpose
Integration test for the "due soon" reminder. It runs the flow the way production does: a task's deadline is set about two days out, then `taskService.remindDueSoon()` (the tasks sweep) runs. It checks that the right people are told exactly once, both in the notification bell and by email. It also checks how privacy requests and ordinary contact messages are treated.

## Key elements
- **`mockEnqueueEmail`**: the mailer adapter is replaced with `jest.mock`, so `enqueueEmail` is a mock. Tests assert on the mail queue, not on rendered copy.
- **`admin()`**: creates an admin user with an authenticator app enabled (`authenticatorEnabledAt`). The comment says this makes them "an administrator who can act".
- **`dueSoonBell(userId)`**: calls `notificationsService.listVisible` as an admin caller in the deployment tenant. It keeps only items with code `notifications.staff.task-due-soon`.
- **`dueSoonMails()`**: filters the enqueued mails to the `notifications.staff-notice` template whose subject starts with "Due soon".
- **`beforeEach` / `afterEach`**: reset the mock, set `NODE_SUPPORT_EMAIL=desk@example.com`, reset domain events, and call `registerModules(enabledModules)`. `afterEach` resets domain events again.
- **Test cases**:
  1. A system task with its deadline set via `giveLife(id, 2, 10)` produces one bell notice and one mail to `admin@example.com`, even though `remindDueSoon()` runs twice.
  2. Delivering the same `onTaskDueSoon` fact twice still gives one bell notice and one mail.
  3. A `privacy` contact task (`giveLife(id, 2, 30)`) gives one bell notice. It also gives one `tasks.contact` mail to `desk@example.com`. That mail's subject contains "Contact request due soon" and "[privacy]", and its `inReplyTo` is `<task-{id}@example.com>`.
  4. An `account` contact task three days out gives no bell notice and no `tasks.contact` mail, because it only has its short SLA.

## Relationships
- Mocks `@infrastructure/adapters/mailer` (`enqueueEmail`).
- Drives `taskService` (`@modules/tasks`) through `remindDueSoon()` and `create()`. Uses `notificationsService` (`@modules/notifications/services`) for `listVisible` and `onTaskDueSoon`.
- Uses `createSystemTask` and `giveLife` from `@modules/tasks/tests/factories`, and `createUser` from `@modules/users/tests/factories`.
- Test support: `setupTestDb`, `asRole`, and `setEnvironment` come from `@tests/*`.
- Kernel: `DEPLOYMENT_TENANT_ID` (`access/tenant`), `callerInScope` (`permissions`), `settleOutboxNudges` (`outbox`), `resetDomainEvents` (`events`), and `registerModules` (`registry`). It registers the real `enabledModules` from `src/modules.ts`, so the actual module wiring is under test.

## Notes
- `settleOutboxNudges()` is awaited after each step so outbox-driven work finishes before assertions.
- `mockEnqueueEmail.mockClear()` is called after setup, so mails from creating the task don't count.
- Test names say "three days" while `giveLife` is passed `2`, and the module comment says "two days away". The code doesn't explain the mismatch.
- The privacy request gets a 30-day deadline. It is reminded and also mailed to the support mailbox. Other contact categories are not.
