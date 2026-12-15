---
source: src/modules/tasks/tests/integration/overdue.test.ts
source_sha256: fd4048cfdb2c2512a1935401086a976b5b60deefb4c6d40c770def80ffe589dc
context_sha256: 9787912295c1b69bb88a5d4f896030536666bf4b5624887de8f746a544c73f15
generated_at: 2026-12-14T14:29:12.462879+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/overdue.test.ts

## Purpose
Integration tests, run against a real test database, for the overdue sweep (`remindOverdue`). They check that an open task past its due date is announced once as `task.overdue`, stamped so it is never announced again, and that closed, not-yet-due, or due-date-less tasks are left alone.

## Key elements
- `setupTestDb()`: starts the real database for the suite.
- `beforeEach` / `afterEach`: reset the domain-event bus, subscribe a collector to `TASK_OVERDUE` that pushes into `heard`, and call `markDomainEventsWired()` so the outbox relay delivers. `afterEach` resets the bus again.
- `heard`: the `task.overdue` facts received in the current test.
- `HOUR_MS`: one hour in milliseconds.
- `dueAgo(hoursAgo)`: creates a system task and backdates its due date (a negative value means still in the future). Returns the task id as a string.
- `describe('remindOverdue')` cases:
  - Announces an open overdue task with `taskId`, `kind` (`export_failed`), `routeSet` (`UserErasure`) and `work` (`users/u1`).
  - Stamps `overdueNotifiedAt` and does not announce a second time.
  - Skips a task closed before the sweep and leaves `overdueNotifiedAt` unset.
  - Leaves a not-yet-due task for a later sweep. `remindOverdue` accepts a `Date` argument, and passing a time 6 hours ahead picks the task up.
  - Ignores a task with no due date.
  - Announces a backlog; outbox rows are written oldest deadline first.
  - Redelivers a notice whose handler threw once, on the next `relayOutbox()` pass.
  - Does not re-announce a reopened task, because both the deadline and the stamp remain.

## Relationships
- `src/modules/tasks/services/index.ts`: supplies `taskService`, whose `remindOverdue()` is the code under test. It returns the number of tasks announced.
- `src/modules/tasks/model.ts`: `taskModel` is used to read `overdueNotifiedAt` and to reopen a task by direct update.
- `src/modules/tasks/events.ts`: provides the `TASK_OVERDUE` event name.
- `src/kernel/events.ts`: provides `onDomainEvent`, `resetDomainEvents`, `markDomainEventsWired` and the `DomainEventMap` type.
- `src/kernel/outbox.ts`: provides `outboxEventModel` (to inspect rows by `name`, `status` and `nextAttemptAt`), `relayOutbox` and `settleOutboxNudges`.
- `src/modules/tasks/tests/factories.ts`: provides `createSystemTask`, `backdateDue` and `closeDirectly`.
- `src/types/index.ts`: provides the `TaskStatus` enum, used when reopening a task by direct update.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.

## Notes
- The suite subscribes to events by hand and calls `markDomainEventsWired()`, because the outbox relay only delivers where the bus is wired.
- Tests call `settleOutboxNudges()` before asserting on `heard`, so that outbox delivery has completed.
- In the backlog test, only the claim order is asserted, through the outbox rows' `createdAt` and `_id` order. Each task is its own aggregate and the relay delivers them in parallel, so `heard` is checked with `arrayContaining`.
- In the redelivery test, the retry is forced by setting `nextAttemptAt` to `new Date(0)` before calling `relayOutbox()`.
