---
source: src/modules/account/controllers/post-2fa-confirm.ts
generated_at: 2026-12-14T11:27:41.512689+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-2fa-confirm.ts

## Purpose
HTTP controller for `POST /account/2fa/methods/{method}/confirm`. It is a thin adapter over `twoFactorService.confirmTwoFactorMethod`. It arms a pending two-factor method against a code the caller has received. It returns backup codes when the account had none at the time the method was armed. Because arming a factor revokes every session, it also re-issues a session so the caller stays signed in.

## Key elements
- `post2faConfirm(request, response)` is the only export. It is an Express handler with these steps:
  1. Reads `id` and `amr` from `request.authContext!`.
  2. Validates the path params with `ConfirmTwoFactorMethodParams`, then the body with `ConfirmTwoFactorMethodBody`. It returns early if either parse fails.
  3. Takes a session snapshot with `sessionSnapshotOf`.
  4. Calls `twoFactorService.confirmTwoFactorMethod(id, method, body.code, callerContextOf(request))`.
  5. Returns early if `refused(response, result)` reports a refusal.
  6. Otherwise calls `remintSession` with `withProofs(amr, AMR.otp)` and responds `200` via `successResponse<TwoFactorConfirmed>`. The payload is `{ ...result.data, ...issued }`.
  7. Maps any rejection to a response with `catchAs(response, 'post2faConfirm')`.
- Metrics: `authTwoFactorEnrollTotal` is incremented with `{ method, status }`. The status is `failure` or `success`.

## Relationships
- `src/infrastructure/http/controller.ts` provides `parseBody` (validation), `refused` (writes the error response for refused results) and `catchAs` (error handling).
- `src/infrastructure/http/request.ts` provides `callerContextOf`, which builds the caller context passed to the service.
- `src/infrastructure/http/response.ts` provides `successResponse`.
- `src/modules/account/session/session.ts` provides `sessionSnapshotOf` and `remintSession`, which capture and re-issue the caller's session.
- `src/modules/account/domain/session-proof.ts` provides `AMR` (used as `AMR.otp`) and `withProofs`, which add the OTP proof to the caller's existing `amr`.
- `src/modules/account/metrics.ts` provides the `authTwoFactorEnrollTotal` counter.
- `src/types/index.ts` provides the `TwoFactorConfirmRequest` and `TwoFactorConfirmed` types.
- `src/modules/account/services/index.ts` provides `twoFactorService`, which holds the actual confirm logic.
- `src/modules/account/routes.ts` is a graph neighbor, presumably where this handler is wired to the endpoint. This file does not reference it directly.
- `src/modules/account/session/strategy.ts` is a graph neighbor, but this file does not use it directly.

## Notes
- The session snapshot must be taken before the service call. Confirming the method deletes the session the request is signed in on.
- The failure metric is incremented in two cases: when the body fails validation and when the service refuses. It is not incremented for path-param validation failures or for thrown errors.
- The failure counter for an invalid body uses `pathParameters.method`. The counter for a service refusal or success uses the destructured `method`, which has the same value.
- The handler assumes auth middleware has already set `request.authContext`, since it uses a non-null assertion.
