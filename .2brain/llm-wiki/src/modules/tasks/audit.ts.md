---
source: src/modules/tasks/audit.ts
source_sha256: d2518f850e79f37409e358f30f5730a4bf83b76f7d10f4a95caab3b3efa0b642
context_sha256: e70e6e38e45fdf8d1b8cf9f8c2e54b7ba24681de89e2625bfecf116f40d29e14
generated_at: 2026-12-14T14:21:17.963610+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/audit.ts

## Purpose
Declares the audit actions emitted by the tasks module and registers them with the app-wide audit type system via TypeScript module augmentation. Reads are audited as well as writes, because task rows hold a stranger's email and free text, so who viewed them is a data-protection question (see `docs/modules/tasks.md#personal-data`). The file points to `src/modules/account/audit.ts` for the rationale behind the augmentation approach.

## Key elements
- `tasksAuditActions` — a `const` object mapping action keys to dotted string identifiers:
  - Staff actions: `ADMIN_TASK_VIEWED`, `ADMIN_TASK_RESOLVED`, `ADMIN_TASK_MARKED_SPAM`, `ADMIN_TASK_REOPENED`, `ADMIN_TASK_ASSIGNED`, `ADMIN_TASK_UNASSIGNED`, `ADMIN_TASK_NOTED`, `ADMIN_TASK_DELETED` (values like `admin.task.viewed`).
  - System events: `SYSTEM_TASK_OPENED` (`system.task.opened`) and `SYSTEM_TASK_CLEARED` (`system.task.cleared`).
- `AuditActionMap` augmentation — adds a `tasks` key to the `AuditActionMap` interface in `@infrastructure/observability/audit`. Its type is the union of all `tasksAuditActions` values.

## Relationships
The neighbor files are linked through the dependency graph. The file itself shows only the action definitions, not how each neighbor uses them.
- `src/modules/tasks/controllers/get-task.ts`, `src/modules/tasks/services/remove.ts`, `src/modules/tasks/services/system.ts` and `src/modules/tasks/services/workflow.ts` are the likely emitters. Their names line up with the view, delete, system open/clear, and workflow (resolve/spam/reopen/assign/note) actions.
- `src/modules/tasks/module.ts` belongs to the same module.
- The integration tests (`src/modules/tasks/tests/integration/service.test.ts`, `src/modules/tasks/tests/integration/system-sources.test.ts`, `src/modules/tasks/tests/integration/workflow.test.ts`) are linked to this file as neighbors.
- The augmented `AuditActionMap` lives in `@infrastructure/observability/audit`.

## Notes
- `as const` keeps the values as literal types, so the `AuditActionMap` union is the exact set of strings, not `string`.
- Adding an action means adding it to `tasksAuditActions`. The union picks it up automatically.
- Action strings use `admin.` or `system.` prefixes to show whether a staff user or the system triggered the event.
