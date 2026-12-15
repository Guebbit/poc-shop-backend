---
source: src/modules/webhooks/controllers/get-deliveries.ts
source_sha256: ae98725d5d044cbabf4ea67efe9dd7eae376595d8c964a4c98f4ffe3e08a2978
context_sha256: 630931876a31bccaaeb71b8fb1c619335be91fd9d85ed817643de98b3ddcc158
generated_at: 2026-12-14T14:51:02.579494+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/get-deliveries.ts

## Purpose
Controller for `GET /webhooks/deliveries`. It returns the calling tenant's webhook delivery log, newest first, optionally filtered by subscription and/or status. It is a thin declaration: query validation and the service call are configured, and the shared list-controller factory handles the rest.

## Key elements
- `listWebhookDeliveries`: the exported controller, built with `createListController` using `entity: 'webhookDeliveries'`.
- `schema`: `ListWebhookDeliveriesQueryParams` (generated from the API schemas) extended with the infra `pageSchema` and `pageSizeSchema` for `page`/`pageSize`, then made `.partial()`, so every query param is optional.
- `runList`: calls `webhooksService.listDeliveries(tenantCallerContextOf(request), parsed)` and returns `Promise<WebhookDeliveriesResponse>`.

## Relationships
- `src/infrastructure/surfaces/create-list-controller.ts`: supplies `createListController`, which wraps the `entity`, `schema` and `runList` config into the actual handler.
- `src/infrastructure/http/schemas.ts`: provides `pageSchema` and `pageSizeSchema`, which replace the generated `page`/`pageSize` definitions.
- `src/infrastructure/http/request.ts`: provides `tenantCallerContextOf`, which builds the tenant caller context from the request, so the listing is scoped to the caller's tenant.
- `src/modules/webhooks/services/index.ts`: provides `webhooksService`, whose `listDeliveries` does the actual query.
- `src/types/index.ts`: provides the `WebhookDeliveriesResponse` type (type-only import, via the `@types` alias).
- `src/modules/webhooks/routes.ts`: the route table that mounts this controller (inferred from the module layout; the controller itself does not reference it).

## Notes
- `status` is validated against the generated wire enum. An unrecognised value is rejected with a 422 rather than silently matching every row. This is the same approach `audit-logs` uses for `outcome`.
- `page`/`pageSize` are swapped for the infra schemas so that an absent value stays absent, leaving `normalizePagination` to apply the defaults.
