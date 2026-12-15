---
source: src/modules/observability/controllers/get-observability-audit.ts
source_sha256: abb934bff0a3a177423ca2637117bf8da91da191f1e9bbdc18ffffb796200104
context_sha256: 26b57b986d9379d7f45d1536b22e1ea22597b3233d1ce8e8ac8159de9a1a424a
generated_at: 2026-12-14T13:13:01.071005+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/controllers/get-observability-audit.ts

## Purpose
Controller for `GET /observability/audit`. It returns a filtered, paged list of the platform's incident events (security refusals, failed sign-ins, worker failures), with each address pseudonymised. It is the one place the observability module reads beyond its own process snapshot, and the reason the module depends on `audit-logs`. It covers operator-visible incidents only. What a tenant's customers did is served by the admin's `GET /audit`.

## Key elements
- `getObservabilityAuditLogs`: the exported controller, built with `createListController`. It uses the entity name `observabilityAuditLogs`.
- `schema`: the generated `ListObservabilityAuditEntriesQueryParams` extended with the infra `pageSchema` and `pageSizeSchema`, then made `.partial()`. The filters are actor, action, outcome, since and until.
- `runList`: calls `auditLogService.searchIncidents`. It passes the parsed query through and converts `since` and `until` from strings to `Date` when present.

## Relationships
- `src/infrastructure/surfaces/create-list-controller.ts`: provides the `createListController` factory that builds the handler.
- `src/infrastructure/http/schemas.ts`: supplies `pageSchema` and `pageSizeSchema`.
- `src/modules/audit-logs/index.ts`: exposes `auditLogService`, the module's public entry point.
- `src/modules/audit-logs/service.ts`: defines the service whose `searchIncidents` method does the query.
- `src/modules/observability/routes.ts`: wires this controller to the `/observability/audit` route.

## Notes
- The generated `outcome` enum rejects values other than `success` or `failure` with a 422. Without it the filter would silently match every row.
- The infra `page` and `pageSize` replace the generated ones. Because of `.partial()`, an absent value stays absent, and `normalizePagination` applies the defaults.
- See `docs/modules/observability.md#the-pipeline` for the wider context.
