---
source: src/modules/notifications/asyncapi.yaml
source_sha256: 92001e4fd489630295752bf9a518d37124d7198c7d2e0761384bbbf83f1bf749
context_sha256: f2c9cdd1d247d73cf4a81e50770b534e1edf2d2f8ee202dbea7bd88b2369c3b7
generated_at: 2026-12-19T11:37:28.715456+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/asyncapi.yaml

## Purpose
The notifications module's AsyncAPI 3.0.0 contract for the per-user SSE stream served at `/notifications/stream`. It is a complete, standalone document, so it can be linted (`npm run lint:asyncapi:modules`) and read on its own. The bundler merges its channels, operations and components into the repo-root contracts. A frame reaches only the connections of the user it concerns.

## Key elements
- **Server `sseNotificationsLocal`**: `localhost:3000`, protocol `http`. It is declared here rather than shared with the observability module. The bundler gives a server to exactly one section, and a document with no server doesn't lint on its own.
- **Channels** (each tagged `x-transport: sse`, which `scripts/contracts/generate-asyncapi-types.ts` reads to pick the SSE channels):
  - `notifications.created`: a notification was written for the connected user.
  - `notifications.deleted`: one or more of the user's notifications are gone.
  - `notifications.read`: the user's notifications were marked read.
- **Operations** (all `action: send`):
  - `sseNotificationCreated`: pushes the whole notification, so clients add it without a refetch. If the per-user cap trims the oldest message, a `notifications.deleted` frame follows right after.
  - `sseNotificationsDeleted`: fires on `DELETE /notifications/{id}`, on `DELETE /notifications`, or when the cap trims. `all` is true when the whole inbox went. A filtered delete (`?audience=`) sends `all: false` plus the ids removed.
  - `sseNotificationsRead`: fires on `POST /notifications/read-all`, so the badge clears in every open tab.
- **Messages**: `NotificationCreatedEvent`, `NotificationsDeletedEvent` and `NotificationsReadEvent`. Their payloads are `NotificationCreatedPayload`, `NotificationsDeletedPayload` and `NotificationsReadPayload`.
- **Notification payload schemas**: these mirror the `Notification` variants in `./openapi.yaml`.
  - Each variant has `id`, `audience` (`own` or `staff`), `code`, `params`, `severity` (`info`, `success`, `warning` or `error`), an optional `readAt` and `createdAt`.
  - All use `additionalProperties: false`.
  - `NotificationStaffWebhookDisabledPayload` uses code `notifications.staff.webhook-disabled`, with params `WebhookDisabledParamsPayload` (`subscriptionId`).
  - The task variants (`task-opened`, `task-overdue`, `task-due-soon`, `task-assigned`) use params `TaskOpenedParamsPayload` (`taskId`, `kind`, optional `category` and `work`) or `TaskAssignedParamsPayload` (`taskId`, `kind`).

## Relationships
- **`src/modules/notifications/openapi.yaml`**: the REST sibling. The payload schemas here repeat its `Notification` union variant for variant instead of using `$ref`. The REST endpoints named in the operation descriptions (`DELETE /notifications/{id}`, `DELETE /notifications`, `POST /notifications/read-all`) are what trigger these frames.
- **`src/modules/observability/asyncapi.yaml`**: the equivalent contract for another module. This file deliberately does not share its server definition.

## Notes
- The payloads are duplicated on purpose. An AsyncAPI document is validated and generated on its own, and the producer being typed against both specs keeps the two in sync. When you change `Notification` in `openapi.yaml`, change it here too.
- Member schemas are listed before the union that names them, because the generated Zod schemas are `const`s.
- A module that adds notices appends its payloads with an `x-extends` fragment.
- A `deleted` frame may name ids the receiving tab never held. A filtered delete also removes staff rows the caller no longer sees.
