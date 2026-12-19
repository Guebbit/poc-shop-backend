---
source: src/modules/tasks/asyncapi.domain-events.yaml
generated_at: 2026-12-19T12:13:45.630333+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment (not a full document) declaring the domain events the tasks module emits. Per its header comment, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml` and is backend-only. All channels use `x-transport: outbox`, and the descriptions say no visitor text travels on the bus the outbox persists.

## Key elements
- **Channels / operations** (each is `action: send`, with address = the channel name minus the `domain.` prefix):
  - `domain.task.opened` (`domainTaskOpened`): a task was inserted, not a repeat of an open one and not spam.
  - `domain.task.overdue` (`domainTaskOverdue`): an open task passed its due date and was claimed by the overdue sweep. Emitted once per task.
  - `domain.task.due_soon` (`domainTaskDueSoon`): an open task is within three days of its due date and was claimed by the same sweep. Emitted once per task.
  - `domain.task.assigned` (`domainTaskAssigned`): a task was given to a colleague. Self-assignment does not emit it.
- **Messages**: `TaskOpenedDomainEvent`, `TaskOverdueDomainEvent`, `TaskDueSoonDomainEvent` and `TaskAssignedDomainEvent`. Each has a matching `...Payload` schema under `components/schemas`.
- **Payload shapes** (all have `additionalProperties: false`):
  - Opened, overdue and due_soon share one shape. Required fields are `tenantId`, `taskId`, `kind` and `routeSet`. Optional fields are `category` and `work`.
  - Assigned requires `tenantId`, `taskId`, `kind`, `routeSet`, `assigneeId` and `assignedAt`. `assigneeId` is the only person told. `assignedAt` is an ISO instant.

## Relationships
- `src/modules/tasks/module.yaml` is the tasks module's own definition. This file is that module's event contract.
- `src/modules/tasks/openapi.yaml` is the module's HTTP contract. The `work` field description refers to `TaskDocument.work`, which is not defined in this file.

## Notes
- Payloads carry only closed codes and ids, with no visitor text. `routeSet` names the permission set that works the task, and its holders are who hear of it.
- The three non-assignment payload schemas are identical copies. A change to one has to be mirrored in the others by hand.
- Overdue and due_soon are each said once per task, never again. Assigned fires on every assignment, so a task handed back and forth announces each time.
- Channel keys use dotted names (`domain.task.due_soon` mixes dots and an underscore). The operation IDs are camelCase.
