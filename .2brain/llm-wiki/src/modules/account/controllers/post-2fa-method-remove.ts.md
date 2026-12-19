---
source: src/modules/account/controllers/post-2fa-method-remove.ts
source_sha256: bcfbc26b449f1f6483b5a9a25ccf7f466c2c5c5b2d28ecf9de4872586824fc6c
context_sha256: b0b1519e57054fe56d1dad1a707554bbcfa884845ef420f4ed083222cf7b3e4a
generated_at: 2026-12-19T11:12:23.326016+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-2fa-method-remove.ts

## Purpose
Express controller for `POST /account/2fa/methods/{method}/remove`. It is a thin HTTP adapter over the two-factor service's method-removal operation. It removes one two-factor method and leaves the others active. It requires fresh critical auth and a valid code, so a stolen but fresh session can't strip factors off one at a time.

## Key elements
- `post2faMethodRemove(request, response)`: the only export. It does the following:
  1. Reads `id` and `amr` from `request.authContext!`.
  2. Validates `request.params` with `RemoveTwoFactorMethodParams` and `request.body` with `RemoveTwoFactorMethodBody`, both via `parseBody`. It returns early if either fails.
  3. Takes a session snapshot with `sessionSnapshotOf(request, id)`.
  4. Calls `twoFactorService.removeTwoFactorMethod(id, method, body.code, callerContextOf(request))`.
  5. If `refused(response, result)` is true, it records a failure metric and returns.
  6. Otherwise it records a success metric and calls `remintSession(...)` with `withProofs(amr, AMR.otp)` and the snapshot. It then replies 200 with `successResponse<AuthTokens>`.
  7. Any error goes to `catchAs(response, 'post2faMethodRemove')`.

## Relationships
- `infrastructure/http/controller`: supplies `parseBody` (schema validation), `refused` (writes the response if the service refused) and `catchAs` (error handler).
- `infrastructure/http/request`: `callerContextOf` builds the caller context passed to the service.
- `infrastructure/http/response`: `successResponse` sends the tokens.
- `account/services`: exports `twoFactorService`, which this controller calls to do the removal.
- `account/session/session`: `sessionSnapshotOf` and `remintSession` capture the current session and issue a new one.
- `account/domain/session-proof`: exports `AMR` and `withProofs`, used to add the OTP proof to the caller's `amr`.
- `account/metrics`: `authTwoFactorDisableTotal` counter, labelled by `method` and `status`.
- `types`: `AuthTokens` and `TwoFactorCodeRequest`.
- `account/routes`: presumably registers this handler. That file isn't shown here.
- `account/session/strategy`: not used directly in this file.

## Notes
- The session snapshot is taken before the service call because removing a factor deletes the session the request is signed in on.
- Removing a factor revokes every session, this one included. The controller re-mints a session so the caller stays signed in, with the `otp` proof added to their `amr`.
- It reuses `authTwoFactorDisableTotal`, the full-disable metric, for per-method removal.
- A body validation failure increments the failure metric. A path-parameter validation failure doesn't.
