---
source: src/modules/notifications/services/subscribers.ts
source_sha256: d168ee898696a07e7d017de1b342949790e76aeab417d8a1bbdd56230d6c1538
context_sha256: fc7c208bc9470070c7480b46356c6c77106f28e3721b8953771473dc6b82b5af
generated_at: 2026-12-14T13:09:48.562680+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/services/subscribers.ts

## Purpose
Maps domain events to in-app staff notices for the notices every project has: webhook auto-disabled, outbox event dead, and task opened, due soon, overdue and assigned. Each export is a handler that turns an event payload into a call to the staff-notification writers in `./staff`. The module's `subscribe()` wires these handlers to the bus. Project-specific notices are not defined here. They live in the module that adds them and call `notificationsService.notifyStaff` / `create` with their own routing.

## Key elements
- `onWebhookSubscriptionAutoDisabled`: notifies webhook managers in the event's tenant. Dedupe key is `webhook-disabled:<subscriptionId>:<disabledAt>`.
- `onOutboxEventDead`: notifies administrators under `DEPLOYMENT_TENANT_ID`. Dedupe key is `outbox-dead:<eventId>`.
- `onTaskOpened`, `onTaskOverdue`, `onTaskDueSoon`: each calls the shared `notifyTaskStaff` helper. For `contact` tasks, each then also calls `taskService.mailMainMailbox` (no extra argument for opened, `'overdue'` for overdue, `'due-soon'` for due soon).
- `onTaskAssigned`: calls `notifyStaffMember` for the new assignee only. It is limited to `[routeSet]`, and its dedupe key is `task-assigned:<taskId>:<assignedAt>`.
- Private helpers:
  - `notifyTaskStaff(code, dedupePrefix, fact)`: builds the body, link and dedupe key (`<prefix>:<taskId>`) and calls `notifyStaff`. It returns the number of people told.
  - `alertSetsOf`: picks the permission sets to alert.
  - `taskParametersOf`: builds the notice params (`taskId`, `kind`, plus optional `category` and `work`).
  - `CONTACT_ALERT_SET`: set to `'TaskManagement'`.
  - `TaskAlertCode`: union of the three task notice codes.

## Relationships
- `./staff` supplies `notifyStaff` and `notifyStaffMember`, which do the actual writing.
- `../staff-routing` supplies `STAFF_ROUTES` (per-code routing) and `staffLinkOf` (link built from the body).
- `@kernel/events` supplies `DomainEventMap`, which types every payload.
- `@kernel/permissions` supplies the `PermissionSetName` type.
- `@kernel/access/tenant` supplies `DEPLOYMENT_TENANT_ID`, the tenant for outbox-dead notices.
- `@modules/tasks` supplies `taskService`, used for `mailMainMailbox`.

## Notes
- Task alerts go to the sets that work a task. For `contact` tasks that set is `TaskManagement` only, not the broader `TaskDisplay` readers. Other kinds use the event's `routeSet`.
- For `contact` tasks the staff route is overridden with `email: 'none'`, so staff get the bell notice only. The main mailbox gets the mail instead.
- `onTaskOverdue` relies on the dedupe key for once-only delivery. The sweep claims a task once, but the outbox delivers at least once.
- `onTaskDueSoon` fires three days before the due date. The sweep claims a contact message only when it is a privacy request, which has a month's deadline.
- `notifyTaskStaff` takes `DomainEventMap['task.opened']` as its payload type, and the overdue and due-soon events are passed to it as-is.
