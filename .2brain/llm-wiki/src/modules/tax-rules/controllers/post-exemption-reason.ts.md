---
source: src/modules/tax-rules/controllers/post-exemption-reason.ts
source_sha256: 7aa3f426ec52efdc23a6c43854c3efaa131fb6815eba686f3671b4078ae99462
context_sha256: d23015ec856b7a85e5124b1d5e7fdd39d70cc8837a5b6a093ab92fae856fbf86
generated_at: 2026-12-19T12:17:44.145157+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/controllers/post-exemption-reason.ts

## Purpose
Express controller for `POST /tax-rules/exemption-reasons` (admin). It validates the request body against the generated `CreateExemptionReasonBody` schema, asks the tax-rules service to add the exemption reason, and replies `201 Created` with a `Location`.

## Key elements
- `postExemptionReason(request, response)`: the only export. It returns a Promise and does the following:
  1. Calls `parseBody(CreateExemptionReasonBody, request.body, response)`. If parsing fails, it returns `Promise.resolve()` and does nothing else. The body is falsy in that case, which suggests `parseBody` has already answered the client. The file doesn't show how.
  2. Calls `taxRulesService.addExemptionReason(body, callerContextOf(request))`.
  3. If `refused(response, result)` is truthy, it returns without further action. This is the service-refusal path.
  4. Otherwise it calls `createdResponse<ExemptionReason>(response, result.data, '/tax-rules/exemption-reasons')`.
  5. Any rejection goes to `catchAs(response, 'postExemptionReason')`.

## Relationships
- `src/infrastructure/http/controller.ts`: supplies `parseBody`, `refused` and `catchAs`, which handle validation, refusals and errors.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: `createdResponse` sends the 201 response.
- `src/modules/tax-rules/services/index.ts`: exports `taxRulesService`, whose `addExemptionReason` method does the actual work.
- `src/types/index.ts`: provides the `ExemptionReason` type used as the response generic.
- `src/modules/tax-rules/routes.ts`: not imported here. It is the neighbor expected to mount this handler on the route.

## Notes
- The handler does not check admin rights itself. The "(admin)" label is only in the doc comment, so any enforcement must happen elsewhere, for example in the routes.
- The `Location` argument is the collection path `/tax-rules/exemption-reasons`, passed as a string. This file does not append the new entry's id to it.
- The module header calls this the standard create-controller pattern: validate, call the service, answer 201 with a Location.
- The `CreateExemptionReasonBody` schema is imported from the generated `@api/schemas.zod` module.
