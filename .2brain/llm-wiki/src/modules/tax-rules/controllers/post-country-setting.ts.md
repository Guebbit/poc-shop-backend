---
source: src/modules/tax-rules/controllers/post-country-setting.ts
source_sha256: ec4897ae4b9cfe11c8be8836071156f5c9806c6b2a9cce71e2907d96b5ff225c
context_sha256: d23015ec856b7a85e5124b1d5e7fdd39d70cc8837a5b6a093ab92fae856fbf86
generated_at: 2026-12-19T12:17:32.603318+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/controllers/post-country-setting.ts

## Purpose
HTTP controller for `POST /tax-rules/country-settings` (admin). It validates the request body against the generated `CreateCountrySettingBody` schema, asks the tax-rules service to add the country setting, and replies `201 Created` with a Location.

## Key elements
- `postCountrySetting(request, response)`: the only export. It is an Express handler that returns a Promise.
  - It parses the body with `parseBody(CreateCountrySettingBody, request.body, response)`. If parsing fails, it resolves immediately and does nothing else. The failure response is presumably sent by `parseBody`, but that is not visible in this file.
  - It calls `taxRulesService.addCountrySetting(body, callerContextOf(request))`.
  - If `refused(response, result)` is truthy, it returns without further action. `refused` handles the refusal response.
  - Otherwise it calls `createdResponse<CountrySetting>(response, result.data, '/tax-rules/country-settings')`.
  - Any rejection goes to `.catch(catchAs(response, 'postCountrySetting'))`.

## Relationships
- `src/infrastructure/http/controller.ts`: supplies `parseBody`, `refused` and `catchAs`, which handle validation, refusal and error handling.
- `src/infrastructure/http/request.ts`: `callerContextOf` extracts the caller context from the request and passes it to the service.
- `src/infrastructure/http/response.ts`: `createdResponse` builds the 201 response.
- `src/modules/tax-rules/services/index.ts`: provides `taxRulesService`, whose `addCountrySetting` does the work.
- `src/types/index.ts`: provides the `CountrySetting` type used as the generic argument to `createdResponse`.
- `src/modules/tax-rules/routes.ts`: a graph neighbor, presumably where this handler is wired to the route. The wiring is not visible in this file.

## Notes
- The Location value passed to `createdResponse` is the collection path `/tax-rules/country-settings`. It does not include the new entry's identifier.
- Every path returns a Promise, including the early return after body validation fails.
- The `CreateCountrySettingBody` schema is imported from the generated `@api/schemas.zod`.
- The file's docs point to `docs/understand/request-flow.md#what-each-layer-does` and `docs/modules/tax-rules.md#the-pipeline`.
