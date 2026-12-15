---
source: src/modules/account/controllers/post-password-change.ts
source_sha256: 709be7ca5274c0f494d39c7635e20fc7e65498b9c2917b9b50c14cb4e3774a41
context_sha256: 58a6b91129ad700ca7a564f3bff8a403d535812e9c062a25ed4386f1957e5b3e
generated_at: 2026-12-14T11:29:00.145186+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-password-change.ts

## Purpose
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
