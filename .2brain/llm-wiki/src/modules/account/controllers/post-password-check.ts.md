---
source: src/modules/account/controllers/post-password-check.ts
source_sha256: c0926986c0f6b1bf298dac8df087c82ee94d4cfc9b685031d2c800c3d7b76cfb
context_sha256: 11cb72e927e937955e109349d1744173271ace81a9f23e973b8f8dba2c9a7e5a
generated_at: 2026-12-14T11:29:09.313709+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-password-check.ts

## Purpose
Express controller for `POST /account/password/check`. It tells a client whether a candidate password appears in known breaches. The endpoint is advisory only and unauthenticated, because signup needs it before an account exists. It never blocks anything. The four password-SET paths remain the real gate and re-check server-side whatever this endpoint returns.

## Key elements
- `postPasswordCheck(request, response)` is the only export. It does the following:
  - Validates `request.body` with `parseBody(CheckPasswordBreachedBody, ...)`. If validation fails it returns early, and `parseBody` is expected to have already written the error response.
  - Calls `checkPasswordBreach(parsed.password)`.
  - Sends the result with `successResponse<PasswordCheck>`.
  - Routes any rejection through `catchAs(response, 'postPasswordCheck')`.

## Relationships
- `src/infrastructure/http/controller.ts` provides `parseBody` (body validation) and `catchAs` (error-to-response handler, tagged with the controller name).
- `src/infrastructure/http/response.ts` provides `successResponse`, which formats the success payload.
- `src/modules/account/services/breached-passwords/index.ts` provides `checkPasswordBreach`, which does the actual breach lookup.
- `src/types/index.ts` provides the `PasswordCheck` type, which is the response payload shape.
- `src/modules/account/routes.ts` is the neighbor that wires this handler to the route.

## Notes
- The handler is not `async`. It returns a promise chain, or `undefined` when validation fails.
- The `catchAs` label `'postPasswordCheck'` is hardcoded and must match the function name by convention.
- Clients must not treat this endpoint's answer as authoritative, because it only advises.
