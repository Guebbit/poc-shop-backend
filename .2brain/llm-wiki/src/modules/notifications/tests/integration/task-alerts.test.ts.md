---
source: src/modules/notifications/tests/integration/task-alerts.test.ts
source_sha256: 3fafe5f9e2851f775f69038312351e0884146d19928affbfd3a4e5a937011c74
context_sha256: 2ed7f9d2632bd2759bd3d85b26feb8f1b4160f327130ae13699c1d352257cfa3
generated_at: 2026-12-14T13:11:42.478620+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/tests/integration/task-alerts.test.ts

## Purpose
Integration test for task alerts, run the way production runs them. It registers the real modules, then files a contact message through the tasks module or hands a task to a colleague. It checks the outcome in the staff bell and in the mock mail queue. It covers three things:
- who is told about a task, namely the roles that can work it;
- what per-person mail may contain, which is a category and a link and never the visitor's words;
- that a contact message gets no per-person mail, while the support mailbox gets the full message.

## Key elements
- **Mocked `enqueueEmail`** (`@infrastructure/adapters/mailer`): `jest.mock` replaces the mail queue, so tests assert on what was enqueued and not on rendered copy. `mockEnqueueEmail` is reset in `beforeEach`.
- **`beforeEach` / `afterEach`**: set up the test DB with `setupTestDb()`, set `NODE_SUPPORT_EMAIL=desk@example.com`, call `resetDomainEvents()`, and call `registerModules(enabledModules)`. `afterEach` resets domain events again.
- **`staff(role, email, locale)`**: creates a user with the given role and an authenticator enabled, so the user counts as able to act.
- **`bellOf(role, userId)`**: calls `settleOutboxNudges()`, then lists the user's visible notifications in the deployment tenant, with the caller scoped to `tenant`.
- **`fileContact(category?)`**: creates a contact task with fixed sensitive text, then waits for the outbox to settle.
- **`noticeMails()`**: queued mails using the `notifications.staff-notice` template.
- **`mailboxMails()`**: queued mails using the `tasks.contact` template.
- **`handOver()`**: creates a system task and two admins, a giver and a taker.
- **Test groups**:
  - `a contact message`
  - `a system task`
  - `a task handed to a colleague`

## Relationships
- **`@infrastructure/adapters/mailer`**: `enqueueEmail` is mocked so the tests can inspect queued mail.
- **`@kernel/events`**: `resetDomainEvents` isolates event subscriptions between tests.
- **`@kernel/registry` and `src/modules.ts`**: `registerModules(enabledModules)` wires the real modules, so events flow end to end.
- **`@kernel/outbox`**: `settleOutboxNudges` waits for outbox-delivered notices before assertions.
- **`@kernel/permissions` and `@kernel/access/tenant`**: `callerInScope` and `DEPLOYMENT_TENANT_ID` build the caller context for reading the bell.
- **`@modules/notifications/services`**: `notificationsService` is the code under test, including `onTaskOpened`, `onTaskDueSoon` and `onTaskOverdue`, and the bell listing used by `bellOf`.
- **`@modules/tasks` and its services**: `taskService` starts the flows by filing contact messages and assigning tasks.
- **`@modules/tasks/tests/factories`**: `createSystemTask` supplies system tasks.
- **`@modules/users/tests/factories`**: `createUser` supplies staff.
- **`@types`**: `TaskCategory`.
- **`@tests/*` helpers** (`callers`, `environment`, `response`, `setup-test-db`): `asRole`, `callerContextAs`, `setEnvironment`, `asSuccess` and `asReject`, plus DB setup.
- **`@api/error-codes`**: `ERROR_CODES` is imported for assertions.

## Notes
- Contact messages:
  - They ring the bell only for roles that work contact tasks (support and admin in the tests). A manager gets nothing.
  - Support staff get no per-person mail. The support mailbox (`desk@example.com`) gets one mail with the full message, a `Reply-To` of the visitor, and a subject containing `[#<last 8 chars of id>] [category]`.
  - The category is shown as a word, such as "Personal data". A message with no category shows "Uncategorised".
  - The mailbox mail is sent even when no staff member can be told by name, for example when the only staff user has no authenticator.
  - A spam submission (with the `website` field set) enqueues no mail.
- Redelivery: calling `onTaskOpened` twice with the same fact still leaves one bell entry.
- System tasks:
  - They notify holders of the task's own `routeSet`. For `UserErasure` that is moderators, not support.
  - They never go to the contact mailbox.
  - Bell entries and mail links use the `work` path if one is given, such as `/en/users/<id>`. Otherwise they fall back to `/en/tasks/<id>`. This also holds for the due-soon and overdue reminders.
- Assignment: the assignee gets a bell entry (`notifications.staff.task-assigned`) and no mail. A user who assigns a task to themselves gets no notice.
- Task ids in the notification-service tests are hardcoded ObjectId-style strings and do not refer to stored tasks.
