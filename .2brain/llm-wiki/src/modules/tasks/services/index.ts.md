---
source: src/modules/tasks/services/index.ts
source_sha256: d430c4015cf633b705b84a0d2cf2e6a7f3cdd158fa1699c1ab07578777eee876
context_sha256: ef405b2be402051bdab23a931b9ce16b6fdc915f31b63f2359421cf408d9ce83
generated_at: 2026-12-19T12:15:35.920230+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/services/index.ts

## Purpose
Barrel file for the tasks module's service layer. It assembles a single `taskService` object from per-use-case files (contact form, staff reads and delete, personal data, reminder sweeps, system tasks, workflow doors) and re-exports the contact-delivery registration API. The business rules the services apply live in `../domain`.

## Key elements
- `taskService`: the aggregated service object. Its members come from these sources:
  - `./contact`: `create`, `submit`, `mailMainMailbox`.
  - `./overdue`: `remindOverdue`, `remindDueSoon`.
  - `./system`: `openSystemTask`, `clearSystemTasks`.
  - `./read`: `search`, `getById`.
  - `./remove`: `removeById`.
  - `./workflow`: everything in the `workflow` object, spread into `taskService`. These are the "doors" that move a task.
  - `./personal-data`: `findOwnTasks`, `findOwnTasksForExport`, `findSystemTasksForExport`, `eraseOwnTasks`.
- `registerContactDelivery`: re-exported from `../contact-delivery`.
- `ContactDelivery`, `ContactMessage`: types re-exported from `../contact-delivery`.

## Relationships
- `src/modules/tasks/contact-delivery.ts`: this file re-exports its registration function and types. Other modules can import them from the services barrel.
- `src/modules/tasks/controllers/*` (`delete-task`, `get-task`, `get-tasks`, `get-task-summary`, `post-task-assign`, `post-task-doors`, `post-task-note`): these call into `taskService`. The doc comment names the controllers as the barrel's consumers.
- `src/modules/account-tasks/services/tasks.ts` and `src/modules/shop-tasks/services/tasks.ts`: sibling modules that depend on this barrel.
- `src/modules/notifications/services/subscribers.ts`: also depends on this barrel.
- The notification integration tests (`src/modules/notifications/tests/integration/task-alerts.test.ts`, `task-due-soon.test.ts`, `task-overdue.test.ts`) and `src/modules/shop-tasks/tests/integration/erasure.test.ts` also depend on it.

## Notes
- The file has no logic of its own. Behavior changes belong in the per-use-case files, and this file only needs editing to add or remove an exposed operation.
- `...workflow` is spread last among the workflow-related members, so a name in `workflow` that matches an earlier key would override it.
- Further background is referenced in `docs/modules/tasks.md#its-neighbourhood`.
