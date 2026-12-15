---
source: src/modules/webhooks/controllers/get-events.ts
source_sha256: 293e76078a5b07ab638d4afdbcb2bb362632b37bdd1d124a445711538ff1e919
context_sha256: 2d2f7226a1656bf90286704a349065b5ff74955ed06d2e98284a2f6ba1086431
generated_at: 2026-12-14T14:51:12.577659+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/get-events.ts

## Purpose
Express controller for `GET /webhooks/events`, the public webhook event catalogue. It returns every event a subscription may filter on, each flagged with whether the calling tenant user may subscribe to it.

## Key elements
- `listWebhookEvents(request, response)`: the only export. It reads the caller from the request and asks the webhooks service for the event catalogue as seen by that caller. It then sends `{ items: WebhookEventCatalogEntry[] }` through `successResponse`.

## Relationships
- `src/infrastructure/http/request.ts`: provides `tenantCallerContextOf(request)`. The controller uses its `.caller` to identify who is asking.
- `src/infrastructure/http/response.ts`: provides `successResponse`, which wraps the payload in the standard success response.
- `src/modules/webhooks/services/index.ts`: provides `webhooksService`. `listWebhookEventCatalog(caller)` builds the catalogue, and the controller contains no business logic of its own.
- `src/types/index.ts`: provides the `WebhookEventCatalogEntry` type, used as the generic parameter for the response payload.
- `src/modules/webhooks/routes.ts`: the neighbor that wires this handler to the `GET /webhooks/events` route.

## Notes
- Per the doc comment, `actions.subscribe` on each entry is true when the event is `public` or the caller holds its read rule. That logic lives in the service, not in this file.
- The handler is synchronous. It does no `await` and no explicit error handling.
