---
source: src/modules/webhooks/controllers/get-delivery.ts
source_sha256: 92a570110b515a76ee4d292e12d79558fa5603933d003e8e4f1b43d27e0321aa
context_sha256: 41282c652a4957b0dd42eed65a06307d529edf8989245c932e8dbef57729fea0
generated_at: 2026-12-14T14:51:08.388565+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/get-delivery.ts

## Purpose
Express controller for `GET /webhooks/deliveries/:id`. It returns a single webhook delivery from the calling tenant's delivery log. A missing delivery, a malformed id, and another tenant's delivery all produce the same 404.

## Key elements
- `getWebhookDelivery(request, response)` is the only export, the route handler. It does the following:
  1. Validates the `:id` param with `requireId`, using the `generic.error-item-gone` not-found message. If validation fails, it returns early (the response has already been sent).
  2. Calls `webhooksService.getDelivery(id, tenantCallerContextOf(request))`.
  3. If `refused(response, result)` reports a refusal, it stops. Otherwise it sends `successResponse<WebhookDelivery>(response, result.data)`.
  4. Any rejected promise goes to `catchAs(response, 'getWebhookDelivery')`.

## Relationships
- `src/infrastructure/http/ids.ts` provides `requireId`, which parses and validates the id and handles the 404 itself.
- `src/infrastructure/http/request.ts` provides `tenantCallerContextOf`, which builds the tenant caller context passed to the service.
- `src/infrastructure/http/response.ts` provides `successResponse`, which formats the success payload.
- `src/infrastructure/http/controller.ts` provides `refused`, which writes the response for a refused service result, and `catchAs`, the error handler for unexpected failures.
- `src/modules/webhooks/services/index.ts` exports `webhooksService`, whose `getDelivery` does the lookup and tenant scoping.
- `src/types/index.ts` provides the `WebhookDelivery` type.
- `src/modules/webhooks/routes.ts` is the route registration file for the webhooks module. It is listed as a graph neighbor, and the controller's doc comment names the route it serves.

## Notes
- The controller returns `undefined` on its early-exit paths. Response handling is done through the helpers rather than by returning a value.
- The 404 for another tenant's delivery is intentionally indistinguishable from a missing one. The controller does no tenant check of its own and relies on the service plus the caller context.
