---
source: src/modules/webhooks/controllers/get-subscriptions.ts
source_sha256: 621d0a16d17c2f80f0f7edefebfd55d02dfcf7f1d327c06bc4404df6de0427f4
context_sha256: 630931876a31bccaaeb71b8fb1c619335be91fd9d85ed817643de98b3ddcc158
generated_at: 2026-12-14T14:51:22.534163+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/get-subscriptions.ts

## Purpose
Controller for `GET /webhooks/subscriptions`. It returns the calling tenant's webhook subscriptions, newest first unless `sort` says otherwise, and never includes a secret. It is built entirely from the shared list-controller factory, so the file only supplies the query schema, input decoding options, and the service call.

## Key elements
- `listWebhookSubscriptions`: the exported controller, created with `createListController`.
  - `entity: 'webhookSubscriptions'` identifies the resource being listed.
  - `schema`: `ListWebhookSubscriptionsQueryParams` (from `@api/schemas.zod`), extended with `pageSchema` and `pageSizeSchema` for `page`/`pageSize`, then made `.partial()`. An absent `page` or `pageSize` stays absent so `normalizePagination` can apply defaults.
  - `input`: `{ booleans: ['enabled', 'autoDisabled'], csvLists: ['sort'] }`. `readInput` decodes `enabled` and `autoDisabled` as booleans and splits `sort` on commas.
  - `runList`: calls `webhooksService.listSubscriptions(tenantCallerContextOf(request), parsed)` and returns `Promise<WebhookSubscriptionsResponse>`.

## Relationships
- `src/infrastructure/surfaces/create-list-controller.ts`: provides `createListController`, which handles the generic list flow around the config given here.
- `src/infrastructure/http/schemas.ts`: provides `pageSchema` and `pageSizeSchema`, which replace the generated `page`/`pageSize` fields.
- `src/infrastructure/http/request.ts`: provides `tenantCallerContextOf`, which derives the tenant caller context from the request.
- `src/modules/webhooks/services/index.ts`: provides `webhooksService`, whose `listSubscriptions` does the actual query.
- `src/types/index.ts`: provides the `WebhookSubscriptionsResponse` type (imported as `@types`).
- `src/modules/webhooks/routes.ts`: the routes file that wires this controller to the endpoint.

## Notes
- The result is tenant-scoped because the service is called with a tenant caller context.
- The query schema is partial, so every query parameter is optional.
