---
source: src/modules/webhooks/controllers/delete-subscription.ts
source_sha256: f363202e47451e99ce43780073d4f4483b9bf0d9a790bde08fafa95571fb770b
context_sha256: dc9f124bcce0adb3c5cc868400aa9e355ef93b1277797fbf4dad496fad9dd370
generated_at: 2026-12-14T14:50:56.763418+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/delete-subscription.ts

## Purpose
Express controller for `DELETE /webhooks/subscriptions/:id`. It permanently removes a webhook subscription. It is hand-written instead of built with `createDeleteController`, because that factory is meant for the soft/hard delete triplet and this module only has a permanent delete.

## Key elements
- `deleteWebhookSubscription(request, response)`: the exported handler.
  - Validates the `:id` param with `requireId`. A malformed id is answered as not found (`generic.error-item-gone`) before the database is queried. If `requireId` returns a falsy value, the handler returns without doing anything further.
  - Calls `webhooksService.removeSubscription(id, tenantCallerContextOf(request))` inside `withIfMatch`.
  - If `refused(response, result)` is true, the handler stops. Otherwise it sends `noContentResponse` (204).
  - Errors are handled by `catchAs(response, 'deleteWebhookSubscription')`.

## Relationships
- `src/infrastructure/http/ids.ts`: `requireId` parses and validates the route id.
- `src/infrastructure/http/preconditions.ts`: `withIfMatch` wraps the delete so an `If-Match` header on the request can fence it.
- `src/infrastructure/http/request.ts`: `tenantCallerContextOf` builds the tenant caller context passed to the service.
- `src/infrastructure/http/response.ts`: `noContentResponse` sends the success response.
- `src/infrastructure/http/controller.ts`: `refused` detects a refusal result that has already been answered. `catchAs` is the error handler, labelled with the handler name.
- `src/modules/webhooks/services/index.ts`: exports `webhooksService`, whose `removeSubscription` method does the actual deletion.
- `src/modules/webhooks/routes.ts`: the neighbor in the dependency graph. The route registration itself is not visible in this file.

## Notes
- The delete is permanent, but the subscription's delivery log is left in place.
- A stale `If-Match` tag answers 412, because the resource is `x-versioned`.
