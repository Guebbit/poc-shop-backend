---
source: src/modules/audit-logs/controllers/get-audit.ts
source_sha256: d1d6b8bbd16ceb27641718609981ea62edabe33138cd658d29937abefe5934a2
context_sha256: 57b0cd9830c3639f588af68d8b04e7484de215622a5abb15147570ee40f46853
generated_at: 2026-12-14T12:13:09.565234+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/controllers/get-audit.ts

## Purpose
Controller for `GET /audit`. It returns a filtered, paged list of a tenant's own action history. It serves the same read that `observability`'s `getObservabilityAuditLogs` serves, but through a tenant key instead of a platform key. The audit-logs service module explains why one collection answers both.

## Key elements
- **`getAudit`**: the exported controller, built with `createListController`. It uses the entity name `auditEntries`.
  - **`schema`**: the generated `ListAuditEntriesQueryParams` extended with the infra `pageSchema` and `pageSizeSchema`, then made `.partial()`, so every query param is optional.
  - **`runList`**: takes the parsed query and calls `auditLogService.search`. It converts the `since` and `until` strings to `Date` objects when they are present, and leaves them `undefined` otherwise.

## Relationships
- **`src/infrastructure/surfaces/create-list-controller.ts`**: supplies the `createListController` factory that turns `entity`, `schema` and `runList` into the controller.
- **`src/infrastructure/http/schemas.ts`**: supplies `pageSchema` and `pageSizeSchema`, which replace the generated `page` and `pageSize` fields.
- **`src/modules/audit-logs/service.ts`**: exports `auditLogService`, whose `search` method `runList` calls to do the actual query.
- **`src/modules/audit-logs/routes.ts`**: the module's route file, a neighbor in the dependency graph. The controller file doesn't show how it is wired there.

## Notes
- The generated `outcome` enum only allows `success` or `failure`. Any other value gets a 422 instead of a filter that silently matches every row.
- `page` and `pageSize` are swapped for the infra schemas so that an absent value stays absent. `normalizePagination` then applies the defaults.
- The `ListAuditEntriesQueryParams` schema is imported from the generated `@api/schemas.zod` module.
- See `docs/modules/audit-logs.md#the-pipeline` for the wider pipeline.
