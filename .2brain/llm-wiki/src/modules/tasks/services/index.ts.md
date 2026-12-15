---
source: src/modules/tasks/services/index.ts
source_sha256: d430c4015cf633b705b84a0d2cf2e6a7f3cdd158fa1699c1ab07578777eee876
context_sha256: 730f932980ed6af0958ea230f24c634a2ad1e410d71582c0372de982e88e72d7
generated_at: 2026-12-14T14:25:45.159784+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/services/index.ts

## Purpose
Barrel file that assembles the tasks module's service from one file per use case and exposes it as a single `taskService` object. It also re-exports the contact-delivery registration API. The business rules the use cases apply live in `../domain`.

## Key elements
- `taskService`: the aggregated service object. It contains:
  - Contact form: `create`, `submit`, `mailMainMailbox` (from `./contact`).
  - Reminder sweeps: `remindOverdue`, `remindDueSoon` (from `./overdue`).
  - System tasks: `openSystemTask`, `clearSystemTasks` (from `./system`).
  - Staff reads and delete: `search`, `getById` (from `./read`) and `removeById` (from `./remove`).
  - Workflow: everything in `workflow` (from `./workflow`), spread in. These are the "doors" that move a task.
  - Personal data: `findOwnTasks`, `findOwnTasksForExport`, `findSystemTasksForExport`, `eraseOwnTasks` (from `./personal-data`).
- `registerContactDelivery`: re-exported from `../contact-delivery`.
- `ContactDelivery`, `ContactMessage`: types re-exported from `../contact-delivery`.

## Relationships
- The controllers (`delete-task`, `get-task`, `get-tasks`, `get-task-summary`, `post-task-assign`, `post-task-unassign`, `post-task-doors`, `post-task-note`) are the intended consumers, going by the module's barrel doc comment.
- `../contact-delivery` provides the delivery registration and types re-exported here.
- The notification files (`src/modules/notifications/services/subscribers.ts` and the task-alerts, due-soon and overdue integration tests), `src/modules/shop-tasks/services/tasks.ts` and the shop-tasks erasure integration test are graph neighbors. The file content does not show how they use it.

## Notes
- No logic lives here. To change behavior, edit the per-use-case file that `taskService` pulls from.
- `...workflow` is spread, so the exact method names it adds are defined in `./workflow`, not in this file.
