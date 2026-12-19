---
source: src/modules/account/controllers/post-2fa-confirm.ts
generated_at: 2026-12-19T11:12:11.232142+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-2fa-confirm.ts

## Purpose
HTTP controller for `POST /account/2fa/methods/{method}/confirm`. It is a thin adapter over `twoFactorService.confirmTwoFactorMethod`. It arms a pending two-factor method using a code the caller received, and returns backup codes when the account had none at the time the method was armed. It also re-issues the caller's session, because arming a factor revokes all existing sessions.

## Key elements
- `post2faConfirm(request, response)` is the only export. It is an Express handler that:
  1. Reads `id` and `amr` from `request.authContext`.
  2. Validates path params with `ConfirmTwoFactorMethodParams` and the body with `ConfirmTwoFactorMethodBody`, both through `parseBody`.
  3. Takes a session snapshot with `sessionSnapshotOf(request, id)`.
  4. Calls `twoFactorService.confirmTwoFactorMethod(id, method, body.code, callerContextOf(request))`.
  5. If the service refuses, it returns early. Otherwise it calls `remintSession` with `withProofs(amr, AMR.otp)` and responds `200` with `TwoFactorConfirmed` (`result.data` merged with the issued session data).
- `authTwoFactorEnrollTotal` is incremented with `status: 'success'` or `'failure'`, labelled by `method`.

## Relationships
- `src/infrastructure/http/controller.ts`: `parseBody` validates input, `refused` detects and writes a service refusal, and `catchAs(response, 'post2faConfirm')` handles errors.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: `successResponse` writes the 200 response.
- `src/modules/account/services/index.ts`: provides `twoFactorService`.
- `src/modules/account/session/session.ts`: `sessionSnapshotOf` and `remintSession` capture and re-issue the session.
- `src/modules/account/domain/session-proof.ts`: provides `AMR` (this file uses `AMR.otp`) and `withProofs`, which add the OTP proof to the caller's existing `amr`.
- `src/modules/account/metrics.ts`: provides the enrollment counter `authTwoFactorEnrollTotal`.
- `src/types/index.ts`: provides `TwoFactorConfirmed` and `TwoFactorConfirmRequest`.
- `src/modules/account/routes.ts` is a graph neighbor, but this file does not import it. The route wiring presumably lives there.
- `src/modules/account/session/strategy.ts` is a graph neighbor, but this file does not import it. Nothing in this file shows how it is used.

## Notes
- The session snapshot must be taken before the service call, because confirming the method deletes the session the request is signed in on.
- The failure metric is incremented in two places: when body validation fails and when the service refuses. Path-parameter validation failure returns without incrementing it.
- `request.authContext!` is asserted non-null, so the route must sit behind authentication.
- Errors are caught by a trailing `.catch(catchAs(...))`. Synchronous code before the promise chain is not covered by it.
