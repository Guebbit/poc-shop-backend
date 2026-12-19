---
source: src/modules/tax-rules/controllers/get-country-settings.ts
source_sha256: 06920fec7ddc94a0ec1e0933c9a4263d31fa97183a5436e7b929b82282e76924
context_sha256: bada4149a8ac30165ddfeeedd0715199eb42c81bc1e44151252093c4faca2bcd
generated_at: 2026-12-19T12:17:12.197979+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/controllers/get-country-settings.ts

## Purpose
Controller for `GET /tax-rules/country-settings` (admin). It returns one page of country setting entries, newest first. It does only wiring: it builds a list controller that parses the query, calls the tax-rules service, and shapes the response.

## Key elements
- `getCountrySettings`: the only export. It is created with `createListController` using these options:
  - `entity: 'countrySettings'`.
  - `schema`: `ListCountrySettingsQueryParams` (from `@api/schemas.zod`), extended with `page: pageSchema` and `pageSize: pageSizeSchema`, then made `.partial()` so every field is optional.
  - `runList`: calls `taxRulesService.listCountrySettings(parsed, callerContextOf(request))`.

## Relationships
- `src/infrastructure/surfaces/create-list-controller.ts`: provides `createListController`, which builds the handler from the options above.
- `src/infrastructure/http/schemas.ts`: provides `pageSchema` and `pageSizeSchema`, which override the pagination fields in the query schema.
- `src/infrastructure/http/request.ts`: provides `callerContextOf`, which turns the request into the caller context passed to the service.
- `src/modules/tax-rules/services/index.ts`: provides `taxRulesService`, whose `listCountrySettings` does the work.
- `src/modules/tax-rules/routes.ts`: this is the neighbor that would wire the controller to the route. The file itself doesn't show that.

## Notes
- The `.partial()` call comes after `.extend()`, so it covers the page and pageSize overrides as well as the generated query params.
- The "newest first" ordering and the admin restriction are not implemented in this file. They are documented in the header comment and presumably handled by the service, the list controller, or the route configuration.
