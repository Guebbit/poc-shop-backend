---
source: src/modules/tasks/events.ts
source_sha256: f258e8287200d150b9ac220583bd5b670319ba87b80598d833943a8755c0dcdd
context_sha256: e3809ff7302f224e0618f559f56d0b419a95ec9f291c85b06e9dc17cb8cd26c0
generated_at: 2026-12-14T14:23:03.138562+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/events.ts

## Purpose
Declares the domain event names the tasks module emits and a helper that builds the shared payload for task events. The events are defined in `./asyncapi.domain-events.yaml`, are internal only (no webhook carries them), and are consumed by `notifications` to produce staff work notices. Because of that, a task is never alerted twice (once from its producer event, once from here).

## Key elements
- `taskFactOf(task)`: builds the `task.opened` payload (`DomainEventMap['task.opened']`) from a task's `_id`, `kind`, `routeSet`, `category` and `work`. It sets `tenantId` to `DEPLOYMENT_TENANT_ID` and `taskId` to `String(task._id)`. `category` and `work` are included only when truthy. It is the single place this shape is built for `task.opened`, `task.overdue` and `task.due_soon`.
- `TASK_OPENED` (`'task.opened'`): event name listeners subscribe to.
- `TASK_OVERDUE` (`'task.overdue'`): a task passing its due date.
- `TASK_DUE_SOON` (`'task.due_soon'`): a task about to pass its due date.
- `TASK_ASSIGNED` (`'task.assigned'`): a task handed to one person.

All four constants use `satisfies DomainEventName`, so they are type-checked against the kernel's event registry.

## Relationships
- `src/kernel/access/tenant.ts`: supplies `DEPLOYMENT_TENANT_ID`, which `taskFactOf` stamps on every payload.
- `src/kernel/events.ts`: supplies the `DomainEventMap` and `DomainEventName` types that the payload and names are checked against.
- `src/modules/tasks/model.ts`: supplies the `TaskDocument` type that `taskFactOf` picks fields from.
- The other neighbors (`src/modules/tasks/index.ts`, `src/modules/tasks/services/contact.ts`, `src/modules/tasks/services/overdue.ts`, `src/modules/tasks/services/system.ts`, `src/modules/tasks/services/workflow.ts`, and the integration tests `src/modules/tasks/tests/integration/due-soon.test.ts`, `overdue.test.ts`, `service.test.ts` and `system-sources.test.ts`) are related through the dependency graph. The file itself does not show how they use it.

## Notes
- `taskFactOf` returns the `task.opened` payload type but is documented as the shared shape for the overdue and due-soon events too. `task.assigned` has no helper in this file.
- `taskId` is stringified, so the payload never carries the raw `_id`.
