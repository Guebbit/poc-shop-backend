---
source: src/modules/webhooks/controllers/post-subscription-enable.ts
source_sha256: b2a48e12ff38491ab958fafab7c53c5a11157d9838e37c6a2e54f4dbe9de6a26
context_sha256: aaeab0c4137b8ceb2a98e80f0c6c464a116d5542e75de704f74ba26d30afd602
generated_at: 2026-12-14T14:51:45.405113+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/post-subscription-enable.ts

## Purpose
Express controller for `POST /webhooks/subscriptions/:id/enable`. It turns a webhook subscription back on, from either kind of "off" state. It responds with 409 when the subscription is already enabled.

## Key elements
- `enableWebhookSubscription(request, response)` is the only export. It does the following:
  1. Validates the `:id` param with `requireId`, using the `generic.error-item-gone` message for not-found. It returns early if the id is invalid.
  2. Builds the caller context with `tenantCallerContextOf(request)`.
  3. Calls `webhooksService.enableSubscription(id, context)`.
  4. If `refused(response, result)` reports a refusal, it returns without further work.
  5. Otherwise it shapes `result.data` with `viewSubscription(result.data, context.caller)`.
  6. It calls `answerAsResource` with the view and `/webhooks/subscriptions/${id}`. A code comment says this sets the subscription's new tag and its resource location (RFC 9110 §8.8.3).
  7. It sends `successResponse<WebhookSubscription>(response, subscription)`.
  8. Any rejected promise goes to `catchAs(response, 'enableWebhookSubscription')`.

## Relationships
- `src/infrastructure/http/ids.ts` provides `requireId`.
- `src/infrastructure/http/request.ts` provides `tenantCallerContextOf`.
- `src/infrastructure/http/controller.ts` provides `refused` (refusal handling) and `catchAs` (error handling).
- `src/infrastructure/http/preconditions.ts` provides `answerAsResource`.
- `src/infrastructure/http/response.ts` provides `successResponse`.
- `src/modules/webhooks/services/index.ts` provides `webhooksService`. Its `enableSubscription` holds the actual enable logic.
- `src/modules/webhooks/services/actions.ts` provides `viewSubscription`, which formats the subscription for the caller.
- `src/types/index.ts` provides the `WebhookSubscription` type.
- `src/modules/webhooks/routes.ts` is a graph neighbor. The route wiring is not shown in this file.

## Notes
- The controller holds no business logic. The 409 "already enabled" outcome comes from the service result and is surfaced through `refused`.
- The handler returns a promise on the service path and `undefined` on the early-return paths.
