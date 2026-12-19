---
source: src/modules/account/controllers/post-password-change.ts
<<<<<<< HEAD
source_sha256: 709be7ca5274c0f494d39c7635e20fc7e65498b9c2917b9b50c14cb4e3774a41
context_sha256: 58a6b91129ad700ca7a564f3bff8a403d535812e9c062a25ed4386f1957e5b3e
generated_at: 2026-12-14T11:29:00.145186+00:00
=======
generated_at: 2026-12-19T06:17:26.152310+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-password-change.ts

## Purpose
<<<<<<< HEAD
Express controller for `POST /account/password`. It is a thin HTTP adapter over `accountService.passwordChangeWithCurrent`. It lets an authenticated user change their password by proving the current one, with no email round-trip (unlike the reset flow). The service revokes all other sessions, and this controller re-issues the caller's own session so they stay signed in.

## Key elements
- **`postPasswordChange(request, response)`** is the only export. Its flow is:
  1. Reads `id` from `request.authContext!`, which the `isAuth` middleware guarantees.
  2. Validates the body with `parseBody(ChangePasswordBody, ...)`. A malformed body is not treated as a wrong password. If validation fails, it increments `authPasswordChangeTotal{status:'failure'}` and returns.
  3. Takes a session snapshot with `sessionSnapshotOf(request, id)` **before** the change, because the change purges every session, including the current one.
  4. Calls `accountService.passwordChangeWithCurrent(id, currentPassword, password, passwordConfirm, callerContextOf(request))`.
  5. If `refused(response, result)` is true, it counts a failure and returns.
  6. Otherwise calls `reissueSession(request, response, id, { amr: [...], snapshot })` and responds `200` with `successResponse<AuthTokens>`.
  7. Any other rejection counts a failure and goes to `rejectDatabaseError(response, 'postPasswordChange', error)`.

## Relationships
- `../services` (`accountService`): performs the password change and the revoke of other sessions.
- `../session/session`: `sessionSnapshotOf` and `reissueSession` capture and then continue the caller's session.
- `../domain/session-proof`: supplies the `AMR` constant used to record the authentication method on the re-issued session.
- `../metrics`: `authPasswordChangeTotal` counts successes and failures.
- `@infrastructure/http/controller`: `parseBody` and `refused` handle validation and service refusals.
- `@infrastructure/http/request`: `callerContextOf` builds the caller context passed to the service.
- `@infrastructure/http/response`: `successResponse` sends the 200 body.
- `@infrastructure/http/errors`: `rejectDatabaseError` handles unexpected errors.
- `@infrastructure/adapters/logger`: the logger records a warning when the re-mint fails.
- `@types`: `ChangePasswordRequest` and `AuthTokens`.
- `../routes` is presumably where this handler is mounted. This file does not show the wiring.

## Notes
- **Re-mint failure still returns success.** By the time the session is re-issued, the password write and the revoke have already succeeded. If `reissueSession` fails, the controller logs a warning (`'Password changed, but the session re-mint failed.'`) and counts a *success*. It then responds `200` with an empty `{}` body, so the client gets no new tokens. Returning a 500 would wrongly say the change failed.
- **Snapshot ordering matters.** The snapshot must be taken before calling the service, because the service purges the current request's session.
- **Duplicate metric increments.** Each exit path increments `authPasswordChangeTotal` itself, and none of them overlap.
- The service handles the one check the schema cannot express, that the password and its repeat match.
=======
Express controller for `POST /account/password`. It is a thin HTTP adapter over `accountService.passwordChangeWithCurrent`. The caller proves their current password, with no email round-trip as in the reset flow. The service revokes all other sessions, and this controller re-mints the caller's own session so the active tab stays signed in.

## Key elements
- `postPasswordChange(request, response)` is the only export. It does the following:
  1. Reads the user `id` from `request.authContext`. The `isAuth` middleware guarantees it is set.
  2. Validates the body with `parseBody(ChangePasswordBody, ...)`. An invalid body counts as a malformed request, not a wrong password. It increments the failure metric and returns.
  3. Takes a session snapshot via `sessionSnapshotOf(request, id)` before the change. The change purges every session, including the current one, and the re-mint needs the snapshot to continue it.
  4. Calls `accountService.passwordChangeWithCurrent(id, currentPassword, password, passwordConfirm, callerContextOf(request))`.
  5. If `refused(response, result)` is true, it increments the failure metric and returns.
  6. Calls `reissueSession(request, response, id, { amr: [AMR.password], snapshot })` and responds `200` with `AuthTokens`.
  7. Sends any other rejection to `rejectDatabaseError(response, 'postPasswordChange', error)` and increments the failure metric.

## Relationships
- `src/infrastructure/http/controller.ts`: supplies `parseBody` (schema validation) and `refused` (writes the refusal response for a failed service result).
- `src/infrastructure/http/response.ts`: `successResponse<AuthTokens>` writes the 200 response.
- `src/infrastructure/http/errors.ts`: `rejectDatabaseError` handles unexpected failures.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/adapters/logger.ts`: the `logger` records a warning when a re-mint failure is swallowed.
- `src/modules/account/services/index.ts`: exports `accountService`, whose `passwordChangeWithCurrent` performs the password write and the revoke of other sessions.
- `src/modules/account/session/session.ts`: `sessionSnapshotOf` and `reissueSession` capture and re-mint the caller's session.
- `src/modules/account/domain/session-proof.ts`: exports `AMR`. `AMR.password` is the authentication-method reference recorded on the re-minted session.
- `src/modules/account/metrics.ts`: the `authPasswordChangeTotal` counter is labelled `status: 'success' | 'failure'`.
- `src/types/index.ts`: provides the `ChangePasswordRequest` and `AuthTokens` types.

## Notes
- If the re-mint fails after the password change and revoke succeed, the controller still returns `200` with an empty body (`{}`, no tokens). It logs a warning with `userId` and `error`, and counts the attempt as `success`. A 500 here would wrongly tell the caller that the change failed.
- The session snapshot must be taken before the service call, because the call invalidates the current session.
- The service handles the check that the repeated password matches. The schema covers only the contract-level field bounds and presence.
>>>>>>> core
