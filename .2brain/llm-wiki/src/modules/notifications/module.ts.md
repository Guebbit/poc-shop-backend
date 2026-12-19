---
source: src/modules/notifications/module.ts
source_sha256: 9c8536d4732a4eeb4761e4b4c7e81db31e5dd121c26619c411f0e5fe557fdb14
context_sha256: 7d11fdeb60c0baa404a25b37c304cfaa310e40c9367bd81a240f57522028c1da
generated_at: 2026-12-19T11:37:44.643565+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/module.ts

## Purpose
Manifest entry for the notifications module, which is the per-user inbox. It holds one row per message per user. A row stays until its owner deletes it, the per-user cap pushes it out, or the account is removed. The module also carries work notices for staff (`audience: staff`). Domain events create the rows, so event producers don't depend on the inbox. A sibling module that writes a notice itself calls `notificationsService`.

## Key elements
- **Default export** is an object `satisfies AppModule` with these fields:
  - `name: 'notifications'`.
  - `mounts`: mounts the `router` from `./routes` at `/notifications`.
  - `config`: registers `notificationsConfig.slice`.
  - `personalData`: two sections for the personal-data subject flow.
    - `notifications`:
      - `collect` returns the items from `notificationsService.list(userId)`.
      - `erase` calls `notificationsService.removeByUserId(userId, session)`. It joins the caller's own hard-delete transaction.
    - `staffNotifications`: `collect` only, via `notificationsService.listStaffNotices(userId)`. A comment says it is erased with the first section because both are the same rows.
  - `subscribe()`: registers `notificationsService` handlers with `onDomainEvent`:

    | Event | Handler |
    |---|---|
    | `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` | `onWebhookSubscriptionAutoDisabled` |
    | `OUTBOX_EVENT_DEAD` | `onOutboxEventDead` |
    | `TASK_OPENED` | `onTaskOpened` |
    | `TASK_OVERDUE` | `onTaskOverdue` |
    | `TASK_DUE_SOON` | `onTaskDueSoon` |
    | `TASK_ASSIGNED` | `onTaskAssigned` |

  - `locales` and `templates`: the `locales` and `templates` directories next to the file, resolved with `__dirname`.

## Relationships
- `@kernel/registry`: supplies the `AppModule` type that the manifest must satisfy.
- `@kernel/events`: supplies `onDomainEvent`, used to subscribe handlers.
- `@kernel/outbox`: supplies the `OUTBOX_EVENT_DEAD` event name.
- `@modules/tasks` and `@modules/webhooks`: this file imports only their event name constants (`TASK_*`, `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED`), so it doesn't depend on their logic.
- `./config`: supplies `notificationsConfig`, whose `slice` is registered.
- `./routes`: supplies the `router` that is mounted.
- `./services`: supplies `notificationsService`, which implements the handlers and the personal-data operations.

## Notes
- The header doc says `./staff-routing` decides who hears the notices every project has, and `access` and `users` decide who that is today. A module that adds its own notices writes them through `notificationsService` with its own routing.
- Because `staffNotifications` has no `erase`, it relies on the `notifications` section's erase removing the same rows.
- The header doc points to `docs/modules/notifications.md#its-neighbourhood` for more context.
