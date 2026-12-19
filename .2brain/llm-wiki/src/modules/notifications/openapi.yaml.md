---
source: src/modules/notifications/openapi.yaml
source_sha256: 11350c1e8a2bf08b73fb9f9460f96f9d90028e1be5763f59b56293c2d1b797ed
context_sha256: f4f436d117c64965437e297cc781ab36cb146d49af9928c9cc2157121baad5ce
generated_at: 2026-12-19T11:38:02.497104+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the notifications module. It defines the signed-in user's in-app notification inbox (their own notices, plus work notices for staff), the live SSE stream endpoint, and the module's schemas. It also contributes this module's section to the account data export.

## Key elements
- **Tag `Notifications`** (`x-family: Core`): the tag all of this module's operations use.
- **`x-personal-data`**: adds two sections to `AccountExportResponse` (`POST /account/export`):
  - `notifications`: the full inbox, read and unread, as an array of `Notification`.
  - `staffNotifications`: an array of `StaffNoticeExport`. It gives when and which kind of notice was sent, never `params`, because those name other people's orders and accounts.
- **`GET /notifications`** (`listNotifications`, bearer auth):
  - Returns the caller's inbox, newest first, plus `audience: staff` work notices for permission sets the caller holds right now.
  - Not paginated, because a per-user cap bounds the inbox.
  - Never returns 404 for an empty inbox.
- **`DELETE /notifications`** (`dismissAllNotifications`):
  - Hard-deletes all of the caller's notifications.
  - The optional `audience` query narrows it to one group.
  - Returns 204 even when nothing was there.
- **`GET /notifications/stream`** (`getNotificationsStream`):
  - Server-Sent Events (`text/event-stream`).
  - Uses `cookieAuth`, because an `EventSource` cannot set an Authorization header.
- **`POST /notifications/read-all`** (`readAllNotifications`): sets `readAt` on every unread notification. It is idempotent and returns 204.
- **`GET /notifications/{id}`** (`getNotificationById`): returns one `Notification`.
- **`DELETE /notifications/{id}`** (`deleteNotificationById`): hard-deletes one notification.
  - For both `{id}` operations, someone else's, an unknown and a malformed id all return the same 404.
- **Schemas**:
  - `NotificationSeverity`: `info`, `success`, `warning` or `error`.
  - `NotificationAudience`: `own` or `staff`.
  - Per-`code` params schemas, such as `WebhookDisabledParams`, `TaskOpenedParams` and `TaskAssignedParams`. All are `additionalProperties: false`.
  - `Notification`, one variant per `code`, each with typed `params`.
  - `NotificationsResponse` and `StaffNoticeExport`. These are referenced from the paths and the export section, but their definitions are not in the visible part of the file.

## Relationships
- **`src/modules/notifications/asyncapi.yaml`**: documents the SSE channels that the stream endpoint carries (created, deleted and read events).
- **`src/modules/notifications/module.ts`**: the module's code. The router mounts `/notifications/stream` above `/{id}`, so the literal segments aren't read as an id.
- **`src/modules/shop-tasks/openapi.notifications.yaml`, `src/modules/shop-tasks/asyncapi.notifications.yaml` and `src/modules/orders/asyncapi.domain-events.yaml`**: sibling contracts in other modules. The task params schemas (`TaskOpenedParams`, `TaskAssignedParams`) describe task notices, so shop-tasks is plausibly where those notices originate. The visible part of the file does not state how these files connect to it.
- **`src/modules/notifications/frontend-links.yaml`**: no interaction is visible in this part of the file. The `work` param on `TaskOpenedParams` is an opaque staff-frontend path.

## Notes
- The file references shared definitions (the `Unauthorized`, `Forbidden`, `NotFound`, `NoContent` and `ValidationError` responses, the `IdPathParam` parameter and the `Id` schema) from `shared/contracts/openapi.root.yaml`, which is not one of its graph neighbors.
- The backend stores a `code` and `params`, never text. The frontend translates `code` from its own locale files, so clients switch on `code` to get the right `params` shape.
- Staff work notices depend on the caller's current permission sets. Losing a role hides the notices it earned. A later promotion shows only notices written after it.
- `DELETE` on the collection is a hard delete. `read-all` is kept as an action because it changes `readAt`, not membership.
- Clients should load `GET /notifications` first (login, reload, reconnect). The stream carries only what is written while it is open.
- The stream is fanned out across app copies over Redis pub/sub.
