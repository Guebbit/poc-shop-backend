---
source: src/modules/tasks/tests/integration/service.test.ts
generated_at: 2026-12-15T06:32:11.352972+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/service.test.ts

## Purpose
Integration tests for the task service (`taskService`) against a real test database. They cover task creation (normalization, due dates, the `task.opened` announcement, the outbox row, the honeypot spam disposition), `mailMainMailbox`, and, per the header comment, the staff search and `removeById`. The HTTP "doors" are tested in a separate file.

## Key elements
- **Module mocks**: `@infrastructure/adapters/mailer` is replaced so `enqueueEmail` is a `jest.fn()` (`mockEnqueueEmail`). `@infrastructure/observability/audit` is replaced with `auditPortMock()` from `@tests/ports`.
- **`setupTestDb()`**: sets up the test database.
- **`beforeEach` / `afterEach`**:
  - `beforeEach` sets `NODE_SUPPORT_EMAIL` to `admin@example.com` and resets the domain events.
  - It then subscribes a listener for `TASK_OPENED` that pushes facts into the local `opened` array.
  - It calls `markDomainEventsWired()` so the outbox relay delivers.
  - `afterEach` clears mocks and resets the domain events.
- **`makePayload(overrides)`**: builds a valid creation payload (name, email, subject, message), so each test varies one field at a time.
- **`describe('create')`**: covers these behaviors:
  - The status starts as `new`.
  - The email is lowercased.
  - Text fields are trimmed.
  - A blank `name` becomes `undefined`.
  - `category` and `reference` are kept (trimmed) or left absent.
  - A privacy-category task is due one calendar month after `createdAt`, using `oneCalendarMonthLaterUtc`. Other tasks are due about 48 hours after `createdAt`.
- **`describe('create — the announcement')`**:
  - A request without a name can still be filed.
  - `task.opened` carries only ids and closed codes (`tenantId`, `taskId`, `kind: 'contact'`, `routeSet: 'TaskDisplay'`, optional `category`). It contains no visitor text.
  - `create` itself enqueues no mail.
- **`describe('mailMainMailbox')`**: covers these behaviors:
  - It mails the support mailbox with the `tasks.contact` template and a `replyTo` of the bare address. The `messageId` is `<task-{id}@example.com>`.
  - A reminder (`'overdue'`) is threaded with `inReplyTo` pointing at the first mail's `messageId`.
  - It sends nothing for a missing task (`MISSING_ID`) or for a system-sourced task.
  - It swallows an enqueue rejection.
- **`describe('create — outbox')`**: a contact message writes exactly one `task.opened` row to `outboxEventModel`. Spam writes none.
- **`describe('create — honeypot')`**:
  - A filled `website` field stores the task as `TaskStatus.spam` and announces nothing.
  - An empty honeypot announces the task.
  - A whitespace-only honeypot is treated as empty.

## Relationships
- **`@modules/tasks/services` (`taskService`)**: the unit under test.
- **`@modules/tasks/events`**: provides the `TASK_OPENED` event name.
- **`@modules/tasks/contact-delivery`**: imports `registerContactDelivery` and `ContactDelivery`.
- **`@modules/tasks/audit`**: imports `tasksAuditActions`. `@infrastructure/observability/audit` is imported as `auditPort`.
- **`@kernel/events`**: `onDomainEvent`, `resetDomainEvents`, `markDomainEventsWired` and the `DomainEventMap` type.
- **`@kernel/outbox`**: `outboxEventModel` for row assertions, and `settleOutboxNudges` to wait for relay delivery before asserting on `opened`.
- **`@kernel/access/tenant`**: `DEPLOYMENT_TENANT_ID` appears in the expected announcement.
- **`@domain-primitives/time`**: `oneCalendarMonthLaterUtc` computes the expected privacy due date.
- **`@types`**: `TaskKind`, `TaskSource` and `TaskStatus` enums.
- **`@infrastructure/adapters/mailer`**: mocked, as described above.
- **Test support**: `@tests/setup-test-db`, `@tests/callers` (`callerContextAs`), `@tests/ports`, `@tests/response` (`asReject`), `@tests/ids` (`MISSING_ID`) and `@tests/environment` (`setEnvironment`).
- **`@modules/tasks/repository`**: `taskRepository.create` seeds a system-opened task directly. This file is listed as a neighbor in the graph, so the repository is a real dependency.

## Notes
- Modules are deliberately not registered. The suite subscribes to `task.opened` itself and calls `markDomainEventsWired()`, because the outbox relay only delivers on a wired bus.
- `NODE_SUPPORT_EMAIL` is set in the test because `dotenv/config` is loaded by `src/app.ts`, which service-level tests never import.
- Tests that assert on announcements must `await settleOutboxNudges()` first.
- The 48-hour due date check allows 1 second of tolerance, because `dueAt` uses the service's clock and `createdAt` is stamped slightly later.
- Several imports (`callerContextAs`, `asReject`, `registerContactDelivery`, `auditPort`, `tasksAuditActions`) are not used in the visible part of the file. They are probably used in the later tests (search, `removeById`).
