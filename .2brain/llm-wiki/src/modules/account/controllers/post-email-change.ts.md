---
source: src/modules/account/controllers/post-email-change.ts
source_sha256: ff8d4d0fed3c5391406449571174e4a82c3922cf7a67b3f03e9dd4dc33d349be
context_sha256: 5a36d0f5e612c268c8035dd95a9951736cde524e1e10917ea8ec46f84b55e766
generated_at: 2026-12-14T11:28:18.294841+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-email-change.ts

## Purpose
Express controller for `POST /account/email-change`. It is a thin HTTP adapter over `accountService.requestEmailChange`. It validates the body, calls the service, and returns the updated account as a resource response. The mails and pending-change state belong to the service.

## Key elements
- `postEmailChange(request, response)`: the exported handler.
  - It reads `request.authContext!`, which must already be set upstream.
  - It parses the body with `RequestEmailChangeBody` through `parseBody`. If parsing fails, `parseBody` has already responded (a 422 for a missing or malformed address) and the handler returns.
  - It calls `accountService.requestEmailChange(authContext.id, parsed.email, callerContextOf(request))`.
  - If `refused(response, result)` is true, it stops.
  - Otherwise it calls `answerAsResource(response, result.data, '/account')`, builds a view with `accountViewOf(result.data, authContext)`, and sends it with `successResponse<AccountView>`.
  - Errors go to `catchAs(response, 'postEmailChange')`.

## Relationships
- `src/infrastructure/http/controller.ts` supplies `parseBody`, `refused` and `catchAs`, which handle validation failures, service refusals and error mapping.
- `src/infrastructure/http/preconditions.ts` supplies `answerAsResource`, which makes the response behave like `GET /account`, including the account's new tag.
- `src/infrastructure/http/request.ts` supplies `callerContextOf`, which extracts caller context from the request for the service.
- `src/infrastructure/http/response.ts` supplies `successResponse`, which sends the success payload.
- `src/modules/account/services/index.ts` supplies `accountService`, the business logic.
- `src/modules/account/session/account-view.ts` supplies `accountViewOf`, which builds the `AccountView` returned to the client.
- `src/types/index.ts` supplies the `AccountView` type.
- `src/modules/account/routes.ts` wires this handler to its route. The step-up guard there runs before the handler.

## Notes
- The handler does not run the step-up check itself. It relies on `routes.ts` having applied the guard unconditionally, and it uses the non-null assertion on `request.authContext`.
- A successful response carries the account representation that `GET /account` would return (`/account` is passed to `answerAsResource`), not a custom confirmation body.
