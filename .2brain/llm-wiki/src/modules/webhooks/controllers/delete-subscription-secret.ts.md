---
source: src/modules/webhooks/controllers/delete-subscription-secret.ts
source_sha256: 203693184f3b8dd00098f989d3812a2fbdc7407db33ffcf44a5d8a76f5fbfe0f
context_sha256: d2d7bea6724300f756731eb9a999340f34895217d7e779e1a40b635fc96fe1ec
generated_at: 2026-12-14T14:50:47.039694+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/delete-subscription-secret.ts

## Purpose
Express controller for `DELETE /webhooks/subscriptions/:id/secrets/:secretId`. It removes one entry from a webhook subscription's secret ring, which is the final step of a secret rotation once every consumer has switched to the new secret.

## Key elements
- `deleteWebhookSubscriptionSecret(request, response)` is the only export. It does the following:
  - Validates the `:id` param with `requireId`. An invalid id produces a not-found response with the message key `generic.error-item-gone`. The handler then returns early.
  - Builds a tenant caller context with `tenantCallerContextOf(request)`.
  - Calls `webhooksService.removeSubscriptionSecret(id, request.params.secretId, context)`.
  - If `refused(response, result)` reports that the service result was refused, the handler stops. Otherwise it responds with `noContentResponse` (204).
  - Rejections are routed through `catchAs(response, 'deleteWebhookSubscriptionSecret')`.

## Relationships
- `src/infrastructure/http/ids.ts`: `requireId` validates the subscription id.
- `src/infrastructure/http/request.ts`: `tenantCallerContextOf` derives the tenant caller context passed to the service.
- `src/infrastructure/http/response.ts`: `noContentResponse` sends the 204.
- `src/infrastructure/http/controller.ts`: `refused` writes the response for refused service results, and `catchAs` handles unexpected errors.
- `src/modules/webhooks/services/index.ts`: exports `webhooksService`, which this controller calls to perform the removal.
- `src/modules/webhooks/routes.ts` is a graph neighbor and is presumably where this handler is mounted. The file itself does not show that wiring.

## Notes
- Per the doc comment, the service returns a 404 for a `secretId` that the ring does not contain. It returns a 422 for a removal that would leave the ring empty, because a subscription with no secret can never sign a delivery. The controller does not decide these itself. They come from the service result via `refused`.
- Only `:id` is validated in the controller. `secretId` is passed to the service as-is.
- The response is 204 with no body, because the updated ring can be read from the subscription.
