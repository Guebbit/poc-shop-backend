---
source: src/modules/tasks/tests/integration/service.test.ts
generated_at: 2026-12-14T14:29:54.617975+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/service.test.ts

## Purpose
Integration tests for `taskService` against a real test database. They pin the behavior of `create` (normalization, due dates, the `task.opened` announcement, the outbox row, the honeypot disposition), `mailMainMailbox`, and, per the header, the staff search and `removeById`. The doors (the entry points that call the service) are tested in their own file. The visible part of the file stops partway through the honeypot cases.

## Key elements
- **Mocks**
  - `@infrastructure/adapters/mailer` is replaced so `enqueueEmail` is a `jest.fn` (`mockEnqueueEmail`). Tests assert which mail was queued.
  - `@infrastructure/observability/audit` is replaced with `auditPortMock()` from `@tests/ports`.
- **`setupTestDb()`**: sets up the database for the suite.
- **`beforeEach` / `afterEach`**
  - `beforeEach` sets `NODE_SUPPORT_EMAIL`, resets the domain events, subscribes a listener for `TASK_OPENED` that collects facts into `opened`, and calls `markDomainEventsWired()`.
  - `afterEach` clears the mocks and resets the domain events.
- **`makePayload(overrides)`**: builds a valid creation payload. Each test overrides one field.
- **`describe('create')`**
  - Status starts as `new`.
  - The email is lowercased.
  - All text fields are trimmed.
  - A blank name becomes `undefined`.
  - `category` and `reference` are kept, with `reference` trimmed.
  - A `privacy` category gets `dueAt = oneCalendarMonthLaterUtc(createdAt)`. Other tasks get roughly 48 hours (within 1 second).
- **`describe('create — the announcement')`**
  - A request with no name is still filed.
  - `task.opened` carries `tenantId`, `taskId`, `kind: 'contact'`, `routeSet: 'TaskDisplay'` and `category` only. It contains no visitor text.
  - `category` is omitted from the announcement when the visitor chose none.
  - `create` itself sends no mail.
- **`describe('mailMainMailbox')`**
  - Mails the support mailbox with the template `tasks.contact`, a `replyTo` of the bare address (a display name containing an injected address does not affect it) and a stable `messageId` of `<task-{id}@example.com>`.
  - The `'overdue'` reminder sets `inReplyTo` to the first mail's `messageId`.
  - Sends nothing for a missing task (`MISSING_ID`) or a system-opened task (`TaskSource.system`, `export_failed`).
  - Resolves to `undefined` even if `enqueueEmail` rejects.
- **`describe('create — outbox')`**: a contact message writes exactly one `task.opened` row in `outboxEventModel`, and spam writes none.
- **`describe('create — honeypot')`**
  - An empty honeypot announces the task.
  - A filled `website` field stores the task with status `spam` and announces nothing.
  - A whitespace-only `website` is treated as empty. Its assertions are cut off in the visible content.

## Relationships
- Calls `taskService` (`src/modules/tasks/services/index.ts`) as the unit under test. Uses `taskRepository` (`src/modules/tasks/repository.ts`) directly to seed a system-opened task.
- `src/modules/tasks/contact-delivery.ts` is imported as `registerContactDelivery` / `ContactDelivery`, but the visible part of the file does not use them. The header says modules are not registered and the test uses its own listener.
- `src/kernel/events.ts` supplies `onDomainEvent`, `resetDomainEvents`, `markDomainEventsWired` and the `DomainEventMap` type. `src/modules/tasks/events.ts` supplies `TASK_OPENED`.
- `src/kernel/outbox.ts` supplies `outboxEventModel` and `settleOutboxNudges`, used to inspect outbox rows and wait for deliveries.
- `src/kernel/access/tenant.ts` supplies `DEPLOYMENT_TENANT_ID`, which is expected in the announcement.
- `src/domain-primitives/time.ts` supplies `oneCalendarMonthLaterUtc`.
- `src/types/index.ts` supplies `TaskStatus`, `TaskKind` and `TaskSource`.
- `tests/support/ids.ts` supplies `MISSING_ID` and `tests/support/environment.ts` supplies `setEnvironment`.
- `tests/support/callers.ts` is imported as `callerContextAs`, but it is not used in the visible part of the file.
- `src/modules/tasks/audit.ts` is imported as `tasksAuditActions` and `src/infrastructure/observability/audit.ts` as `auditPort`. Neither is used in the visible part, and the audit port is mocked.
- `src/infrastructure/adapters/mailer.ts` is mocked so `enqueueEmail` is a `jest.fn`.

## Notes
- The mail queue and the audit port are mocked. The database, repository, outbox and service are real.
- `mailMainMailbox` reads `NODE_SUPPORT_EMAIL` at call time. The test sets it in `beforeEach` because `dotenv/config` is only loaded in `src/app.ts`.
- Domain modules are not registered. The suite subscribes by hand and calls `markDomainEventsWired()` so the outbox relay will deliver.
- Tests that check announcements call `await settleOutboxNudges()` before reading `opened`.
- The 48-hour SLA check allows 1 second of tolerance because `dueAt` comes from the service's clock and `createdAt` is stamped by mongoose timestamps.
