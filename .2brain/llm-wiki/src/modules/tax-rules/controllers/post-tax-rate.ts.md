---
source: src/modules/tax-rules/controllers/post-tax-rate.ts
source_sha256: 1b56a236b5c081c6386acacc7290fa3bf00c4e03680fb58611fddf1438179cfb
context_sha256: d23015ec856b7a85e5124b1d5e7fdd39d70cc8837a5b6a093ab92fae856fbf86
generated_at: 2026-12-19T12:17:54.763328+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/controllers/post-tax-rate.ts

## Purpose
Express controller for `POST /tax-rules/rates` (admin). It validates the request body against the generated `CreateTaxRateBody` schema, asks the tax-rules service to add one VAT rate entry, and replies with 201 and a Location.

## Key elements
- `postTaxRate(request, response)`: the only export. It returns a Promise.
  - It calls `parseBody(CreateTaxRateBody, request.body, response)`. If parsing fails, it returns `Promise.resolve()` and stops. The response is presumably already written by `parseBody`.
  - It calls `taxRulesService.addTaxRate(body, callerContextOf(request))`.
  - If `refused(response, result)` is truthy, it returns without further action.
  - Otherwise it sends `createdResponse<TaxRate>(response, result.data, '/tax-rules/rates')`.
  - Rejections go to `.catch(catchAs(response, 'postTaxRate'))`.

## Relationships
- `src/infrastructure/http/controller.ts` provides `parseBody` (body validation), `refused` (handles a refused service result) and `catchAs` (error handler tagged with the controller name).
- `src/infrastructure/http/request.ts` provides `callerContextOf`, which builds the caller context passed to the service.
- `src/infrastructure/http/response.ts` provides `createdResponse`, which sends the 201 response.
- `src/modules/tax-rules/services/index.ts` provides `taxRulesService`, whose `addTaxRate` method is called to add the entry.
- `src/types/index.ts` provides the `TaxRate` type used as the `createdResponse` generic.
- `src/modules/tax-rules/routes.ts` is a graph neighbor and presumably mounts this handler on the route. This file doesn't show that wiring.

## Notes
- The `CreateTaxRateBody` schema is imported from the generated `@api/schemas.zod`.
- The controller does no authorization itself. The "(admin)" restriction is only stated in the doc comment, so it must be enforced elsewhere, presumably in the route setup.
- The Location passed to `createdResponse` is the collection path `/tax-rules/rates`. The file doesn't show whether `createdResponse` appends an id.
- The file's docs link to `docs/understand/request-flow.md` and `docs/modules/tax-rules.md` for the layer and pipeline conventions.
