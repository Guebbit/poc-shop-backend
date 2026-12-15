---
source: src/modules/notifications/controllers/get-notification.ts
source_sha256: 60095a09dc129ec59b5a37c2f8a7819526651b42a3242472857347fdbb277ad2
context_sha256: 5e29715b1abf7db7a60b15201a86aadccb706ed4aaf09e74d1e96174729b47ec
generated_at: 2026-12-14T13:07:20.500814+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/controllers/get-notification.ts

## Purpose
Express controller for `GET /notifications/:id`. It is a thin HTTP adapter over `notificationsService.get`. It returns one of the caller's own notifications. An id that belongs to someone else gets the same 404 as an id that does not exist.

## Key elements
- **`getNotification(request, response)`** is the only export. It is a request handler typed as `Request<{ id: string }>`.
  1. It validates the `id` param with `requireId`, using the not-found message key `notifications.not-found`. If validation fails it returns early. It relies on `requireId` having already written the error response.
  2. It calls `notificationsService.get(request.caller!, id)`.
  3. If `refused(response, result)` reports a refusal, it returns without further action.
  4. Otherwise it sends `successResponse<Notification>(response, result.data, 200)`.
  5. Any rejection goes to `catchAs(response, 'getNotificationById')`.

## Relationships
- `src/infrastructure/http/ids.ts` provides `requireId`, which validates the id param and handles the not-found response.
- `src/infrastructure/http/controller.ts` provides `catchAs` (error handling for the promise chain) and `refused` (checks whether the service result is a refusal and responds if so).
- `src/infrastructure/http/response.ts` provides `successResponse`, which sends the 200 payload.
- `src/modules/notifications/services/index.ts` provides `notificationsService`. Its `get` method holds the actual lookup and ownership logic.
- `src/types/index.ts` provides the `Notification` type, imported through the `@types` alias.
- `src/modules/notifications/routes.ts` is the wiring for this handler. It is listed as a neighbor, but the controller file itself does not show the route definition.

## Notes
- The handler reads `request.caller!` with a non-null assertion. It assumes upstream middleware has already authenticated the request and set `caller`.
- The controller does no ownership check of its own. The "someone else's id looks like 404" behavior comes from the service and the helpers.
- The error label is `'getNotificationById'`, which differs from the exported function name.
