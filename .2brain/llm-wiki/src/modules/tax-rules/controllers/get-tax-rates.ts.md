---
source: src/modules/tax-rules/controllers/get-tax-rates.ts
source_sha256: 464532f00e43d90cc64fc086843c5f2e34fb23be5090c6babe5513e24ce9a9d0
context_sha256: bada4149a8ac30165ddfeeedd0715199eb42c81bc1e44151252093c4faca2bcd
generated_at: 2026-12-19T12:17:22.111068+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/controllers/get-tax-rates.ts

## Purpose
Controller for `GET /tax-rules/rates` (admin), which returns one page of VAT rate entries, newest first. It is thin wiring. It validates the query, calls the tax-rules service, and leaves response shaping to a shared list-controller factory.

## Key elements
- `getTaxRates`: the exported controller, built with `createListController`. Its config has three parts:
  - `entity: 'taxRates'`.
  - `schema`: `ListTaxRatesQueryParams` (from `@api/schemas.zod`), extended with `pageSchema` for `page` and `pageSizeSchema` for `pageSize`, then made `.partial()` so every query param is optional.
  - `runList`: calls `taxRulesService.listTaxRates(parsed, callerContextOf(request))`.

## Relationships
- `src/infrastructure/surfaces/create-list-controller.ts`: supplies `createListController`, which this file configures with the entity name, the query schema and the `runList` callback.
- `src/infrastructure/http/schemas.ts`: supplies `pageSchema` and `pageSizeSchema`, which override the pagination fields of the generated query schema.
- `src/infrastructure/http/request.ts`: supplies `callerContextOf`, which turns the request into the caller context passed to the service.
- `src/modules/tax-rules/services/index.ts`: supplies `taxRulesService`, whose `listTaxRates` does the actual listing.
- `src/modules/tax-rules/routes.ts`: the routes file that wires this controller to the endpoint.

## Notes
- `.partial()` is applied after `.extend(...)`, so the pagination fields are optional too.
- The "newest first" ordering and the admin restriction are not implemented in this file. They are presumably handled by the service or the route.
