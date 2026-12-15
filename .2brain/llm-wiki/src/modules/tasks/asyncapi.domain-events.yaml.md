---
source: src/modules/tasks/asyncapi.domain-events.yaml
source_sha256: 003ce635204d9d1e08998e569b4ee37662bc593d4690d7abfadf20e94991ebdc
context_sha256: 9d6be43e56b7c74752d63a3ffe7ae5895450ccf6df7f9309d82039c243665f61
generated_at: 2026-12-14T14:21:05.665800+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a full document) declaring the domain events the tasks module emits. Per its header comment, it is merged into the `domain-events` section of the shared domain-events contract and is backend-only. All events are sent over the `outbox` transport, so payloads are persisted and deliberately carry only closed codes and ids, never visitor text.

## Key elements
Each event has a channel, a `send` operation, a message and a payload schema.

- **`domain.task.opened`** (address `task.opened`, op `domainTaskOpened`): a task was inserted, not a repeat of an open one and not spam. Payload `TaskOpenedDomainEventPayload`.
- **`domain.task.overdue`** (address `task.overdue`, op `domainTaskOverdue`): an open task passed its due date and was claimed by the overdue sweep. Emitted once per task. Payload `TaskOverdueDomainEventPayload`.
- **`domain.task.due_soon`** (address `task.due_soon`, op `domainTaskDueSoon`): an open task is within three days of its due date and was claimed by the same sweep. Emitted once per task. Payload `TaskDueSoonDomainEventPayload`.
- **`domain.task.assigned`** (address `task.assigned`, op `domainTaskAssigned`): someone gave a task to a colleague. Self-assignment does not emit it. Payload `TaskAssignedDomainEventPayload`.

Payload schemas (all `additionalProperties: false`):
- **opened / overdue / due_soon**: share the same shape.
  - Required: `tenantId`, `taskId`, `kind`, `routeSet` (the permission set that works the task, whose holders are who hear of it).
  - Optional: `category` (a contact task's category, if the visitor chose one) and `work` (the staff screen that does the work, if the opener named one).
- **assigned**: required `tenantId`, `taskId`, `kind`, `routeSet`, `assigneeId` (who now holds it, and the only person told) and `assignedAt` (ISO instant). It has no `category` or `work`.

## Relationships
- `src/modules/tasks/module.yaml` is the tasks module's declaration. This file is the module's event contract, which is merged into the shared domain-events contract. The `module.yaml` content isn't shown here, so the exact wiring is not documented on this page.

## Notes
- The overdue and due_soon events come from the same sweep, each claimed once per task and never repeated.
- `assigned` carries `assignedAt` because a task handed back and forth announces itself each time.
- The three sweep and open payload schemas are duplicated rather than shared via a common `$ref`, so changes must be made in each.
- Operation `messages` refs point to `#/channels/<channel>/messages/<Message>`, and channel messages refer to `#/components/messages/*`.
