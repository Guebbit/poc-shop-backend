---
source: src/modules/webhooks/controllers/post-delivery-replay.ts
source_sha256: 54290055c8fb6d5521baaa413eda026d82f42b135910617718d407dfb4f3eb7d
context_sha256: 41282c652a4957b0dd42eed65a06307d529edf8989245c932e8dbef57729fea0
generated_at: 2026-12-14T14:51:28.058176+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/post-delivery-replay.ts

## Purpose
Express controller for `POST /webhooks/deliveries/:id/replay`, a support action that re-sends a previously recorded webhook delivery. Per its doc comment, the replay is synchronous and uses the subscription's *current* url and secret ring (not the values from the original delivery).

## Key elements
- **`replayWebhookDelivery(request, response)`** — the only export. Request handler flow:
  1. Validates `:id` with `requireId`, using `notFound: 'generic.error-item-gone'`. A malformed id is answered as an unknown one, before the database is queried. If validation fails, it returns early (the response is handled by `requireId`).
  2. Calls `webhooksService.replayDelivery(id, tenantCallerContextOf(request))`.
  3. If `refused(response, result)` reports the result was refused, it returns without further action.
  4. Otherwise it responds with `successResponse<WebhookDelivery>(response, result.data)`.
  5. Rejections are handled by `catchAs(response, 'replayWebhookDelivery')`.

## Relationships
- `src/infrastructure/http/ids.ts` — supplies `requireId` for path-id validation.
- `src/infrastructure/http/request.ts` — supplies `tenantCallerContextOf`, which builds the tenant/caller context passed to the service.
- `src/infrastructure/http/response.ts` — supplies `successResponse` for the success reply.
- `src/infrastructure/http/controller.ts` — supplies `refused` (handles refused service results) and `catchAs` (error handling, tagged with the handler name).
- `src/modules/webhooks/services/index.ts` — provides `webhooksService`, whose `replayDelivery` does the actual replay.
- `src/types/index.ts` — provides the `WebhookDelivery` type for the response payload.
- `src/modules/webhooks/routes.ts` — the routes module, which is the neighbor that would wire this handler to its path. The wiring isn't visible in this file.

## Notes
- The controller holds no business logic; it only validates, delegates, and maps the result to a response.
- It returns the promise chain, but returns `undefined` on the early-exit paths.
- Further documentation is referenced at `docs/modules/webhooks.md#managing-it`.
