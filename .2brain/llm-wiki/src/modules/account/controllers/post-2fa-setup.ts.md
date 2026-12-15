---
source: src/modules/account/controllers/post-2fa-setup.ts
source_sha256: 7158c96635c6a4e097890913a07e84200b8a969a5dcba11b04c1891e485aa7d4
context_sha256: 47a64b4a4a9f75a4b86488cef2ed60755b2170206a6d0efc5ac0601e0a8ec293
generated_at: 2026-12-14T11:28:07.481042+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-2fa-setup.ts

## Purpose
HTTP controller for `POST /account/2fa/methods/{method}/setup`. It is a thin adapter that validates the request and delegates to `twoFactorService.setupTwoFactorMethod`. That call starts, or restarts, enrollment of one two-factor method for the authenticated account.

## Key elements
- **`post2faSetup(request, response)`** is the only export, an Express handler. Its steps:
  1. Reads `id` from `request.authContext!`.
  2. Validates `request.params` against `SetupTwoFactorMethodParams` and returns early if validation fails.
  3. Validates `request.body ?? {}` against `SetupTwoFactorMethodBody`. The body is optional, because the account's first factor sends none.
  4. Calls `twoFactorService.setupTwoFactorMethod(id, parsed.method, body.code, callerContextOf(request))`.
  5. On `result.success === false`, calls `rejectResponse(response, result.status, result.errors)`.
  6. On success, calls `successResponse<TwoFactorSetup>(response, result.data)`.
  7. Passes any thrown or rejected error to `catchAs(response, 'post2faSetup')`.

## Relationships
- `@infrastructure/http/controller` (`src/infrastructure/http/controller.ts`) supplies `parseBody`, which validates params and body with the zod schemas, and `catchAs`, which handles errors.
- `@infrastructure/http/request` (`src/infrastructure/http/request.ts`) supplies `callerContextOf`, which builds the caller context passed to the service.
- `@infrastructure/http/response` (`src/infrastructure/http/response.ts`) supplies `successResponse` and `rejectResponse`.
- `../services` (`src/modules/account/services/index.ts`) exports `twoFactorService`, which holds the business logic.
- `src/types/index.ts` provides the `TwoFactorSetup` response type.
- `src/modules/account/routes.ts` is where the route is wired to this handler. The "fresh critical auth" guard mentioned in the doc comment is applied at the route level, not in this file.

## Notes
- Once any factor is armed, setup requires a code from one of them. The doc comment's reasoning is that setup is where an attacker holding a stolen session could plant their own secret. The controller only forwards `body.code`; the service enforces the requirement.
- Restarting setup for an armed authenticator app keeps the old one armed until the confirm step swaps them. Restarting an armed email method returns 422. Both behaviors are in the service and are only documented here.
- The handler relies on `request.authContext!` being set by upstream auth middleware. It does not check for it.
- When validation fails, `parseBody` has already written the response, so the handler just returns.
- The params and body schemas (`SetupTwoFactorMethodParams`, `SetupTwoFactorMethodBody`) are imported from `@api/schemas.zod`.
