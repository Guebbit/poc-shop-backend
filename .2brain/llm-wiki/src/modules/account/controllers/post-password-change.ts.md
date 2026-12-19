---
source: src/modules/account/controllers/post-password-change.ts
source_sha256: 709be7ca5274c0f494d39c7635e20fc7e65498b9c2917b9b50c14cb4e3774a41
context_sha256: 58a6b91129ad700ca7a564f3bff8a403d535812e9c062a25ed4386f1957e5b3e
generated_at: 2026-12-19T11:12:37.458434+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-password-change.ts

## Purpose
Express controller for `POST /account/password`. It is a thin HTTP adapter over the account service's `passwordChangeWithCurrent`. It lets an authenticated user change their password by proving the current one, with no email round-trip (unlike the reset flow). The service revokes every other session, and the controller re-issues the caller's own session so they aren't signed out of the tab they're using.

## Key elements
- `postPasswordChange(request, response)` is the only export, an Express handler. Its flow:
  1. Reads `id` from `request.authContext!`. The `isAuth` middleware guarantees it is set.
  2. Validates the body with `parseBody` against the `ChangePasswordBody` schema. On failure it increments the failure metric and returns. A missing or out-of-bounds field counts as a malformed request, not a wrong password.
  3. Takes a session snapshot with `sessionSnapshotOf(request, id)` before the change. The change purges every session, including this request's, and the re-mint needs the snapshot to continue the one it replaces.
  4. Calls the service's `passwordChangeWithCurrent(id, currentPassword, password, passwordConfirm, callerContextOf(request))`.
  5. If `refused(response, result)` is true, it increments the failure metric and returns.
  6. Otherwise it calls `reissueSession(request, response, id, { amr: [...], snapshot })` with the password authentication method and responds `200` with `successResponse<AuthTokens>`.

## Relationships
- `src/infrastructure/http/controller.ts`: supplies `parseBody` (body validation) and `refused` (turns a refused service result into a response).
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: `successResponse` writes the 200 response.
- `src/infrastructure/http/errors.ts`: `rejectDatabaseError` handles unexpected errors from the outer `.catch`.
- `src/modules/account/services/index.ts`: provides the `accountService` used for the password change.
- `src/modules/account/session/session.ts`: provides `sessionSnapshotOf` and `reissueSession`. `src/modules/account/session/strategy.ts` is a graph neighbor, but this file doesn't use it directly.
- `src/modules/account/domain/session-proof.ts`: provides the `AMR` constant, whose password value is attached to the re-issued session.
- `src/modules/account/metrics.ts`: `authPasswordChangeTotal` counter, labelled `status: 'success' | 'failure'`.
- `src/infrastructure/adapters/logger.ts`: its logger records a warning when the re-mint fails.
- `src/types/index.ts`: supplies the `ChangePasswordRequest` and `AuthTokens` types.
- `src/modules/account/routes.ts` is a graph neighbor. This file doesn't import it, so the route presumably wires the controller in.

## Notes
- If the re-mint fails after the password write and revoke have succeeded, the controller logs a warning and still returns `200` with an empty `{}` body (no tokens) and counts it as a success. The password did change and all prior sessions are already gone, so a 500 would misreport what happened.
- Any error outside the re-mint (snapshot, service call) goes to `rejectDatabaseError(response, 'postPasswordChange', error)` and counts as a failure.
- The service adds only the check the contract can't express, that the repeated password matches. Field presence and bounds are checked by the schema.
