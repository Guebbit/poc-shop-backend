---
source: src/modules/webhooks/controllers/post-subscription-secret.ts
source_sha256: 732ddf52f9c8e17c0d08acd3d580a809491229f4ce3ef999760f84dd557a9bb1
context_sha256: aaeab0c4137b8ceb2a98e80f0c6c464a116d5542e75de704f74ba26d30afd602
generated_at: 2026-12-14T14:51:57.102601+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/post-subscription-secret.ts

## Purpose
Express controller for `POST /webhooks/subscriptions/:id/secrets`. It mints a new ring secret for a webhook subscription and returns the plaintext once, in `newSecret`. The old secret stays active until it is dropped via `DELETE .../secrets/:secretId`.

## Key elements
- `createWebhookSubscriptionSecret(request, response)` is the only export, and it is the request handler.
  - It validates the `:id` param with `requireId`, using the `generic.error-item-gone` message for not-found. If there is no valid id, it returns without continuing.
  - It builds a tenant/caller context with `tenantCallerContextOf(request)`.
  - It calls `webhooksService.createSubscriptionSecret(id, context)`.
  - If `refused(response, result)` reports a refusal, it stops.
  - Otherwise it builds a subscription view with `viewSubscription(result.data.subscription, context.caller)`.
  - It calls `answerAsResource` with the path `/webhooks/subscriptions/${id}`.
  - It sends `successResponse<WebhookSubscriptionCreated>` containing the subscription view plus `newSecret`.
  - Errors go to `catchAs(response, 'createWebhookSubscriptionSecret')`.

## Relationships
- `src/infrastructure/http/ids.ts` supplies `requireId`, which parses and validates the route id.
- `src/infrastructure/http/request.ts` supplies `tenantCallerContextOf`, which builds the context passed to the service.
- `src/infrastructure/http/controller.ts` supplies `refused` (handles service refusals) and `catchAs` (error handling for the promise chain).
- `src/infrastructure/http/preconditions.ts` supplies `answerAsResource`, which sets the subscription's new tag and resource location.
- `src/infrastructure/http/response.ts` supplies `successResponse`, which writes the success body.
- `src/modules/webhooks/services/index.ts` exports `webhooksService`, which performs the secret creation.
- `src/modules/webhooks/services/actions.ts` exports `viewSubscription`, which shapes the subscription for the caller.
- `src/types/index.ts` provides the `WebhookSubscriptionCreated` response type.
- `src/modules/webhooks/routes.ts` is the neighbor that wires this handler to the route. The controller itself does not reference it.

## Notes
- The plaintext `newSecret` is added to the body only after `answerAsResource` has been given the secret-free `subscription` view. The in-code comment says the body carries the one-time secret in addition to the subscription.
- The handler returns `undefined` early, without a response of its own, when `requireId` fails. Presumably `requireId` has already written the error response.
