---
source: src/modules/notifications/openapi.yaml
source_sha256: 11350c1e8a2bf08b73fb9f9460f96f9d90028e1be5763f59b56293c2d1b797ed
context_sha256: e0f8d4768fc28b1df25182cb190614b965c1898810925be1b57cc7c9635f0b7b
generated_at: 2026-12-14T13:08:28.517552+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/openapi.yaml

## Purpose
This is the OpenAPI 3.1 contract for the notifications module. It defines the REST endpoints for the signed-in user's in-app notifications, including the staff "work notices". It also declares the module's tag, its section of the account data export, and the schemas used only by these paths. The live SSE stream is documented separately in `asyncapi.yaml`.

## Key elements
- **Tag `Notifications`** (`x-family: Core`): every operation files under it.
- **`x-personal-data`**: this module's section of the `POST /account/export` response. The bundler adds it to `AccountExportResponse`.
  - `notifications` is the full inbox, read and unread. It is empty, never absent.
  - `staffNotifications` uses `StaffNoticeExport`. It gives when and which kind of notice was sent, and never `params`, because `params` name other people's orders and accounts.
- **Paths**
  - `GET /notifications` (`listNotifications`): the caller's inbox, newest first. It also returns `audience: staff` notices for the caller's site, but only while the caller holds the required permission sets. It is not paginated, because the per-user cap bounds the inbox. It never returns 404. It returns a `NotificationsResponse`.
  - `DELETE /notifications` (`dismissAllNotifications`): a hard delete of all the caller's notifications. The optional `audience` query narrows it to one group. It returns 204, including when there was nothing to delete.
  - `GET /notifications/stream` (`getNotificationsStream`): a Server-Sent Events stream (`text/event-stream`). It authenticates with `cookieAuth`.
  - `POST /notifications/read-all` (`readAllNotifications`): sets `readAt` on every unread notification. It returns 204 and is idempotent.
  - `GET /notifications/{id}` (`getNotificationById`): returns one `Notification`.
  - `DELETE /notifications/{id}` (`deleteNotificationById`): a hard delete that returns 204.
- **Schemas** (the visible part of `components.schemas`)
  - `NotificationSeverity` is `info | success | warning | error`. It describes meaning, not colour.
  - `NotificationAudience` is `own | staff`.
  - `Notification` is one variant per `code`, each with its own typed `params`.
  - `WebhookDisabledParams` carries `subscriptionId`.
  - `TaskOpenedParams` carries `taskId`, `kind`, and optionally `category` and `work`.
  - `TaskAssignedParams` begins after that; the rest of the file is not covered here.

## Relationships
- `asyncapi.yaml` (same directory) documents the event channels behind `GET /notifications/stream`. This file only declares the stream endpoint and refers the reader there for the channels and their payloads.

## Notes
- The backend stores a `code` and `params`, never text. The frontend translates the code from its own locale files. Clients switch on `code` to get the matching `params` shape.
- `/notifications/stream` is mounted above `/{id}` in the router, so Express does not read the literal segments as an id.
- The stream uses `cookieAuth` (the HttpOnly refresh cookie) because an `EventSource` cannot set an `Authorization` header. The other operations use `bearerAuth`.
- Shared responses, the `IdPathParam` parameter and the `Id` schema are `$ref`'d from the shared root contract rather than defined here.
- Someone else's notification, an unknown id and a malformed id all return the same 404, so a probe cannot tell them apart.
- A notification persists until the owner deletes it, the per-user cap trims it, or the account is removed. The staff cap is 200 rows.
- Losing a role hides the staff notices that role earned. A member promoted later sees only notices written after the promotion.
- `read-all` moves `readAt` and not membership, so it stays a `POST` action and is not a `DELETE`.
- The stream carries only what is written while it is open. A client should call `GET /notifications` on login, reload or reconnect.
