---
source: src/modules/webhooks/controllers/post-subscription.ts
source_sha256: 8a73021a3c8df1caa893379b2a743f215720cbe26a834a7d915b9011144c8b5a
context_sha256: 48afe8f6d926819050fa30cfdc22040db8d33b5cd86641eac542a4212d7a3475
generated_at: 2026-12-14T14:52:11.023638+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/post-subscription.ts

## Purpose
Express controller for `POST /webhooks/subscriptions`. It validates the request body, asks the webhooks service to create a subscription, and replies with `201 Created`. The response includes the one-time `secret`.

## Key elements
- **`createWebhookSubscription(request, response)`** is the only export, and it is the route handler.
  1. Validates `request.body` with `parseBody(CreateWebhookSubscriptionBody, ...)`. If validation fails it returns without further work. `parseBody` is passed `response`, so it presumably writes the error response itself.
  2. Builds a tenant/caller context with `tenantCallerContextOf(request)`.
  3. Calls `webhooksService.createSubscription(body, context)`.
  4. If `refused(response, result)` is true, it returns, since the refusal has been handled.
  5. Otherwise it maps `result.data.subscription` through `viewSubscription(..., context.caller)`.
  6. Builds the location `/webhooks/subscriptions/{id}`.
  7. Calls `answerAsResource(response, subscription, location)`.
  8. Sends `createdResponse<WebhookSubscriptionCreated>` with `{ ...subscription, secret: result.data.secret }` and the location.
  9. Any rejection goes to `.catch(catchAs(response, 'createWebhookSubscription'))`.

## Relationships
- **`src/infrastructure/http/controller.ts`** supplies `parseBody`, `refused` and `catchAs`, which handle validation, service refusals and error mapping.
- **`src/infrastructure/http/request.ts`** supplies `tenantCallerContextOf`, which extracts the tenant/caller context from the request.
- **`src/infrastructure/http/response.ts`** supplies `createdResponse`, which sends the 201 response with its location.
- **`src/infrastructure/http/preconditions.ts`** supplies `answerAsResource`, which sets the resource's real tag and location on the response before the body is sent.
- **`src/modules/webhooks/services/index.ts`** exports `webhooksService`, whose `createSubscription` does the actual creation.
- **`src/modules/webhooks/services/actions.ts`** exports `viewSubscription`, which turns the stored subscription into the caller-facing view.
- **`src/types/index.ts`** supplies the `CreateWebhookSubscriptionRequest` and `WebhookSubscriptionCreated` types.
- **`src/modules/webhooks/routes.ts`** is the neighbor that wires this handler to the route. This file doesn't show that wiring.

## Notes
- The `secret` is added only to the creation response body. The view passed to `answerAsResource` does not include it. The source comment says this is because the tag is the subscription's real tag, while the body also carries the one-time secret.
- The request body is validated with the `CreateWebhookSubscriptionBody` schema, imported from `@api/schemas.zod`.
- `url` is validated as `https://` by the generated schema's own `pattern` (see `openapi.yaml`). Per the source comment, it is re-validated against the resolved IP on every delivery, because DNS can change after creation. The source links to `docs/understand/defences/ssrf.md#making-the-server-fetch`.
- The handler returns early without a value on validation failure or refusal. Responses are written through the helpers, not returned.
