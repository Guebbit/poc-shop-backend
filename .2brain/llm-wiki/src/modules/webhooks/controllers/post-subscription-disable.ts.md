---
source: src/modules/webhooks/controllers/post-subscription-disable.ts
source_sha256: 65ebe3521f3108a2f1e5e37da3a6afbd602bcb26cf129743fbc9d58716a8893a
context_sha256: aaeab0c4137b8ceb2a98e80f0c6c464a116d5542e75de704f74ba26d30afd602
generated_at: 2026-12-14T14:51:39.379591+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/post-subscription-disable.ts

## Purpose
Express controller for `POST /webhooks/subscriptions/:id/disable`. It manually pauses a webhook subscription and returns the updated subscription. The handler's doc comment says it responds 409 when the subscription is already paused.

## Key elements
- `disableWebhookSubscription(request, response)` — the only export. Handler flow:
  1. Validates the `:id` param with `requireId`, using the not-found message key `generic.error-item-gone`. It returns early if the id is missing or invalid.
  2. Builds the tenant/caller context with `tenantCallerContextOf(request)`.
  3. Calls `webhooksService.disableSubscription(id, context)`.
  4. If `refused(response, result)` reports a refusal, it returns without doing anything else.
  5. Otherwise it maps `result.data` to a view with `viewSubscription(result.data, context.caller)`.
  6. It calls `answerAsResource` with the path `/webhooks/subscriptions/${id}`, then sends the view with `successResponse<WebhookSubscription>`.
  7. Any rejected promise goes to `catchAs(response, 'disableWebhookSubscription')`.

## Relationships
- `src/infrastructure/http/ids.ts` (`requireId`) — parses and validates the route id.
- `src/infrastructure/http/request.ts` (`tenantCallerContextOf`) — supplies the tenant and caller context passed to the service.
- `src/infrastructure/http/controller.ts` (`refused`, `catchAs`) — handles service refusals and thrown errors.
- `src/infrastructure/http/preconditions.ts` (`answerAsResource`) — attaches the resource's new tag and location to the response.
- `src/infrastructure/http/response.ts` (`successResponse`) — sends the success payload.
- `src/modules/webhooks/services/index.ts` (`webhooksService`) — `disableSubscription` does the actual disabling.
- `src/modules/webhooks/services/actions.ts` (`viewSubscription`) — converts the subscription into the caller-specific view that is returned.
- `src/types/index.ts` (`WebhookSubscription`) — the response payload type.
- `src/modules/webhooks/routes.ts` is a graph neighbor. This file doesn't import it, so the route registration is presumably there, but that isn't visible in this file.

## Notes
- The handler returns `undefined` on the early-return paths (invalid id, refused result). In those cases the response has already been written by `requireId` or `refused`.
- The 409 for an already-paused subscription is not produced in this file. It is presumably part of the service's refusal result, which `refused` turns into a response.
