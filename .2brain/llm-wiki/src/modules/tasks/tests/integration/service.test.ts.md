---
source: src/modules/tasks/tests/integration/service.test.ts
source_sha256: d4918bc1b252a675de4ab5d359200cf10c0a8095dae759ad375bf1aa21c5fccd
context_sha256: 3f6aaf4d4acd42e6b79a0532f5a604e30b88c22a3673687d8f5eebbeca73f09d
generated_at: 2026-12-19T12:16:08.512723+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/service.test.ts

## Purpose
Integration tests for the task service (`taskService`) running against a real test database. They pin the behavior of `create` (email lowercasing, field trimming, blank `name` becoming `undefined`, route set and due date, honeypot handling), the `task.opened` announcement and outbox row, and `mailMainMailbox`. The module doc also mentions the staff search and `removeById`, but those cases are not in the visible part of the file. The HTTP doors are tested in a separate file.

## Key elements
- **Mocks**
  - `@infrastructure/adapters/mailer` is replaced so `enqueueEmail` is a `jest.fn` (`mockEnqueueEmail`). Tests assert which mail was queued.
  - `@infrastructure/observability/audit` is replaced with `auditPortMock()` from `@tests/ports`.
- **`setupTestDb()`** provides the database lifecycle.
- **`beforeEach` / `afterEach`**
  - Sets `NODE_SUPPORT_EMAIL=admin@example.com` through `setEnvironment`.
  - Resets the domain event bus and subscribes a test listener for `TASK_OPENED` that collects facts in `opened`.
  - Calls `markDomainEventsWired()` so the outbox relay delivers.
  - After each test, clears mocks and resets domain events.
- **`makePayload(overrides)`** builds a valid creation payload (name, email, subject, message) so each test varies one field.
- **`describe('create')`**
  - New tasks get status `new`.
  - Email is lowercased and all text fields are trimmed.
  - A blank name becomes `undefined`.
  - `category` and `reference` are kept (the reference is trimmed).
  - A `privacy` category is due in one calendar month (`oneCalendarMonthLaterUtc`). Other tasks are due in about 48 hours.
- **`describe('create — the announcement')`**
  - A request without a name is accepted.
  - `task.opened` carries only `tenantId`, `taskId`, `kind: 'contact'`, `routeSet: 'TaskDisplay'` and an optional `category`. It must not contain the visitor's name, email or message text.
  - `create` itself sends no mail.
- **`describe('mailMainMailbox')`**
  - Sends one mail to the support mailbox with the template `tasks.contact`.
  - The mail's `replyTo` is the bare email address, even if the name contains an injected address.
  - The `messageId` is `<task-{id}@example.com>`.
  - A reminder (`'overdue'`) gets an `inReplyTo` pointing at the first mail and a different `messageId`.
  - Nothing is sent for a missing task (`MISSING_ID`) or a system-opened task.
  - A queue failure is logged and swallowed.
- **`describe('create — outbox')`**: a contact task writes one `task.opened` row to `outboxEventModel`. Spam writes none.
- **`describe('create — honeypot')`**
  - An empty `website` field announces the task.
  - A filled one stores the task with status `spam` and announces nothing.
  - A whitespace-only value is treated as empty.

## Relationships
- `@modules/tasks/services` (`taskService`) is the unit under test.
- `@modules/tasks/repository` (`taskRepository`) creates a system-source task directly in the `mailMainMailbox` test.
- `@modules/tasks/events` (`TASK_OPENED`) and `@kernel/events` (`onDomainEvent`, `resetDomainEvents`, `markDomainEventsWired`, `DomainEventMap`) are used to capture announcements.
- `@kernel/outbox` provides `outboxEventModel` for querying rows and `settleOutboxNudges` for waiting until relay delivery has finished.
- `@kernel/access/tenant` supplies `DEPLOYMENT_TENANT_ID` for the expected event payload.
- `@infrastructure/adapters/mailer` and `@infrastructure/observability/audit` are mocked.
- `@domain-primitives/time` supplies `oneCalendarMonthLaterUtc`, used to compute the expected due date.
- `@types` supplies `TaskKind`, `TaskSource` and `TaskStatus`.
- Test support helpers (`@tests/*`): `setupTestDb`, `callerContextAs`, `observePort`, `asReject`, `MISSING_ID`, `setEnvironment`.
- `@modules/tasks/contact-delivery` (`registerContactDelivery`, `ContactDelivery`) and `@modules/tasks/audit` (`tasksAuditActions`) are imported. Their use is not visible in the shown portion.

## Notes
- Modules are not registered in this suite. The `task.opened` listener is wired by hand, and `markDomainEventsWired()` is needed because the outbox relay only delivers when the bus is marked wired.
- Tests that check announcements call `await settleOutboxNudges()` first, because delivery is asynchronous.
- `NODE_SUPPORT_EMAIL` is set in the test because `dotenv/config` is only loaded in `src/app.ts`, which service-level suites never import.
- The 48-hour due date is checked with a tolerance of under 1 second, because the service's clock and the `createdAt` timestamp differ slightly.
