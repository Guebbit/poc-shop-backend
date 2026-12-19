---
source: src/modules/tax-rules/controllers/get-exemption-reasons.ts
source_sha256: 90455786a759bc3e249fd82b6f66d4e953e1823328616b7ff1ee2657632ed533
context_sha256: bada4149a8ac30165ddfeeedd0715199eb42c81bc1e44151252093c4faca2bcd
generated_at: 2026-12-19T12:17:17.243514+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/controllers/get-exemption-reasons.ts

## Purpose
Controller for `GET /tax-rules/exemption-reasons` (admin). It returns one page of exemption reason entries, newest first. It is thin wiring: `createListController` builds the controller, and the file only supplies the query schema and the service call.

## Key elements
- `getExemptionReasons`: the exported controller, created with `createListController`. Its configuration is:
  - `entity: 'exemptionReasons'`.
  - `schema`: `ListExemptionReasonsQueryParams` (from `@api/schemas.zod`), extended with `page: pageSchema` and `pageSize: pageSizeSchema`, then made `.partial()`, so every query param is optional.
  - `runList(parsed, request)`: calls `taxRulesService.listExemptionReasons(parsed, callerContextOf(request))`.

## Relationships
- `src/infrastructure/surfaces/create-list-controller.ts`: provides `createListController`, which builds the controller from the config above.
- `src/infrastructure/http/schemas.ts`: provides `pageSchema` and `pageSizeSchema`, which override the pagination fields in the query schema.
- `src/infrastructure/http/request.ts`: provides `callerContextOf`, which derives the caller context from the request and passes it to the service.
- `src/modules/tax-rules/services/index.ts`: provides `taxRulesService`, whose `listExemptionReasons` does the actual listing.
- `src/modules/tax-rules/routes.ts`: this is a graph neighbor. The file itself doesn't show how the route is wired, but the controller is presumably registered there.

## Notes
- `.partial()` is applied after `.extend(...)`, so it covers the overridden `page` and `pageSize` as well as the generated params.
- The "newest first" ordering and the admin restriction are not implemented in this file. Any such logic lives in the service, the route or the shared list controller.
