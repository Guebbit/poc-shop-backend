---
source: src/modules/tasks/tests/integration/due-soon.test.ts
source_sha256: 23282865226ba7fc104ca5a6abb6ed3a0fe3a81fd05dead29917cfc5b116ab8a
context_sha256: 9601d0d806983bea1b2a06b0cc25992eac1b404e7b094eb538b89d12e302838d
generated_at: 2026-12-14T14:28:03.493598+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/due-soon.test.ts

## Purpose
Integration tests, run against a real test database, for the due-soon sweep (`taskService.remindDueSoon`). They check that an open task within three days of its deadline, and with a longer life than that, is announced once as `task.due_soon`. Every other task is left alone, and a task reminded early is still reminded when it goes overdue.

## Key elements
- `setupTestDb()`: sets up the real database for the suite.
- `heard`: collects `task.due_soon` facts received during a test. It is reset in `beforeEach`.
- `beforeEach` / `afterEach`: reset the domain-event bus, subscribe to `TASK_DUE_SOON` with `onDomainEvent`, and call `markDomainEventsWired()`. `afterEach` resets the bus again.
- `taskDue(dueInDays, lifeDays)`: helper that creates a system task, applies `giveLife`, and returns the task id.
- `describe('remindDueSoon')` cases:
  - A task due in 2 days is announced once. A second sweep returns 0. The event carries `taskId`, `kind: 'export_failed'`, `routeSet: 'UserErasure'` and `work: 'users/u1'`. The stored task gets a `dueSoonNotifiedAt` date.
  - A task due in 4 days is skipped, then picked up by a sweep run with a date 2 days later (`remindDueSoon` takes an optional date).
  - A task with only 1 day of life is skipped.
  - A task closed before the sweep is skipped and gets no `dueSoonNotifiedAt`.
  - A task already past its deadline is skipped, because it is overdue rather than due soon.
  - A task warned early is still reminded by `remindOverdue()` once it goes overdue.
  - A task created via `taskService.create` with category `privacy` is reminded. One with category `account` is not.
  - An uncategorised contact task (`TaskKind.contact`, `routeSet: 'TaskManagement'`) is never reminded.
  - A task with `noDueSoon: true` is never reminded.

## Relationships
- `src/modules/tasks/services/index.ts`: `taskService` supplies `remindDueSoon`, `remindOverdue` and `create`, which are the code under test.
- `src/modules/tasks/model.ts`: `taskModel` is used to read back `dueSoonNotifiedAt` and to set `noDueSoon` directly.
- `src/modules/tasks/repository.ts`: `taskRepository` is imported and used to create the uncategorised contact task directly.
- `src/modules/tasks/events.ts`: provides the `TASK_DUE_SOON` event name that the suite subscribes to.
- `src/kernel/events.ts`: provides `onDomainEvent`, `resetDomainEvents`, `markDomainEventsWired` and the `DomainEventMap` type.
- `src/kernel/outbox.ts`: `settleOutboxNudges()` is awaited so that outbox-delivered events reach the subscriber before the assertions.
- `src/modules/tasks/tests/factories.ts`: `createSystemTask`, `giveLife` and `closeDirectly` set up task state.
- `src/types/index.ts`: provides `TaskKind` and `TaskSource`.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.

## Notes
- The outbox relay only delivers events where the bus is wired. The suite subscribes by hand, so it calls `markDomainEventsWired()` itself.
- Tests that assert on `heard` call `settleOutboxNudges()` first, since events are delivered through the outbox rather than synchronously.
- Eligibility, as exercised by these tests, depends on the task's state (open), its time to deadline (within 3 days, not past), its total life (longer than 3 days), its kind or category, and the `noDueSoon` opt-out.
