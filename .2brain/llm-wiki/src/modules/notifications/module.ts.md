---
source: src/modules/notifications/module.ts
source_sha256: 9c8536d4732a4eeb4761e4b4c7e81db31e5dd121c26619c411f0e5fe557fdb14
context_sha256: 8f6bee441356553fa291828e8ec29ee18ddbf9bf9b3a3cba95ff537684b8846f
generated_at: 2026-12-14T13:08:11.658248+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/module.ts

## Purpose
Manifest entry for the notifications module, which owns the per-user notifications inbox. It registers the module's routes, config slice, personal-data handling, domain-event subscriptions, and locale/template directories with the kernel. Events write inbox rows, so producing modules don't depend on the inbox. The module also carries staff work notices (`audience: staff`).

## Key elements
- **Default export** (`satisfies AppModule`): the module manifest, named `notifications`.
  - `mounts`: mounts `router` at `/notifications`.
  - `config`: contributes `notificationsConfig.slice`.
  - `personalData`: two sections.
    - `notifications`: `collect` returns the items from `notificationsService.list(userId)`. `erase` calls `notificationsService.removeByUserId(userId, session)` and joins the caller's hard-delete transaction.
    - `staffNotifications`: `collect` only, using `notificationsService.listStaffNotices(userId)`. It is erased with the first section because both are the same rows.
  - `subscribe`: registers `onDomainEvent` handlers on `notificationsService` for these events:
    - `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` → `onWebhookSubscriptionAutoDisabled`
    - `OUTBOX_EVENT_DEAD` → `onOutboxEventDead`
    - `TASK_OPENED` → `onTaskOpened`
    - `TASK_OVERDUE` → `onTaskOverdue`
    - `TASK_DUE_SOON` → `onTaskDueSoon`
    - `TASK_ASSIGNED` → `onTaskAssigned`
  - `locales` and `templates`: point to the `locales` and `templates` directories next to the file.

## Relationships
- `@kernel/registry`: supplies the `AppModule` type that the manifest must satisfy.
- `@kernel/events`: supplies `onDomainEvent`, used for subscriptions.
- `@kernel/outbox`: supplies the `OUTBOX_EVENT_DEAD` event name.
- `@modules/tasks` and `@modules/webhooks`: only their event-name constants are imported (`TASK_*`, `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED`).
- `./config`: supplies `notificationsConfig`, whose `slice` is registered.
- `./routes`: supplies `router`, mounted at `/notifications`.
- `./services`: supplies `notificationsService`, which implements all the handlers and personal-data operations.
- `tests/integration/erasure-shop.test.ts`: a related integration test. The file content doesn't show how it uses this module.

## Notes
- Inbox rows are kept until the owner deletes them, the per-user cap pushes them out, or the account is erased.
- A sibling module that writes a notice directly should call `notificationsService`. Modules that add staff notices pass their own routing. Routing for the notices every project has lives in `./staff-routing`, which this file doesn't import.
- Further documentation: `docs/modules/notifications.md#its-neighbourhood`.
