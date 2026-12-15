---
source: src/modules/tasks/services/overdue.ts
source_sha256: 69facfe256b040ec14698e82bd93dac416a4560bb9df93de69fd14ef75d24cbe
context_sha256: 13353693e98f6e86221d2bef10b79c17b4cbaf1c9d67798b5598c4d197f8d6b6
generated_at: 2026-12-14T14:25:57.058160+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/services/overdue.ts

## Purpose
Implements the tasks module's reminder sweeps. An open task past its due date is announced once as `task.overdue`, and an open task about to fall due is announced once as `task.due_soon`. Both go through the outbox. The tasks engine owns the sweeps because it owns the due date (`dueAt`) and the "already notified" markers (`overdueNotifiedAt`, `dueSoonNotifiedAt`). Deciding who receives the events is left to `notifications`.

## Key elements
- `remindOverdue(now = new Date())` — announces every open overdue task as `task.overdue` and returns how many were announced. It claims tasks via `taskRepository.claimOverdue`.
- `remindDueSoon(now = new Date())` — announces every open task due within three days as `task.due_soon` and returns the count. It claims tasks via `taskRepository.claimDueSoon`, which also defines which tasks qualify.
- `announceAll` (internal) — loops `claimAndAnnounce` until no task is left to claim, and returns the count.
- `claimAndAnnounce` (internal) — runs one conditional claim and writes the outbox event row in a single transaction. The event payload is `taskFactOf(task)` and the aggregate id is `String(task._id)`. It resolves to a boolean indicating whether a task was claimed.

## Relationships
- `src/kernel/outbox.ts`: `announceInTransaction` runs the claim and writes the event row in one transaction.
- `src/modules/tasks/events.ts`: supplies the event names `TASK_OVERDUE` and `TASK_DUE_SOON`, and `taskFactOf` to build the payload.
- `src/modules/tasks/model.ts`: supplies the `TaskDocument` type that a claim returns.
- `src/modules/tasks/repository.ts`: supplies `taskRepository`, whose `claimOverdue` and `claimDueSoon` methods perform the conditional stamp that picks one task.
- `src/modules/tasks/services/index.ts`: a neighbor in the dependency graph. The file shows no direct interaction with it.

## Notes
- Each claim and its outbox row share one transaction. Overlapping sweeps cannot claim the same task. After a crash, both the stamp and the event roll back, and the next sweep claims the task again.
- Delivery is at-least-once. Receivers dedupe on `task-overdue:<id>` and `task-due-soon:<id>`.
- A task closed or spam-marked before the sweep reaches it is not claimed.
- `now` is a single clock reading per sweep. It can be passed in explicitly.
- Tasks are claimed one at a time, sequentially. The code comments say a backlog is expected to be only a handful.
- The module doc links to `docs/modules/tasks.md#the-overdue-reminder`.
