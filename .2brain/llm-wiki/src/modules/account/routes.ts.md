---
source: src/modules/account/routes.ts
source_sha256: 3d118bda34e9191d069300abf9becbeeb0073d3448764f80fb7b46934566a7e0
context_sha256: 11ec0b0171d13485b9f8560315753d71bfcdf55efdc95aaec0df731ec0df84ff
generated_at: 2026-12-14T11:34:50.925287+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/routes.ts

## Purpose
Express router for the account module. It wires HTTP endpoints for auth (login, signup, refresh, logout), password reset and change, email verification and email change, re-authentication, two-factor, sessions, account export, deletion and restore, and OAuth linking. Each route is paired with its rate limiters, auth guards and controller. The file's header says the address book shares the `/account` prefix from `@modules/addresses/routes`. The mount point is `./module.ts`.

## Key elements
- `router`: the exported `Router()`. It applies `getAuth` first, so `request.authContext` is populated whenever a token is present. It then applies `noStore` to every route.
- `callerHasTwoFactor(request)`: returns true when `request.authContext?.twoFactorArmed === true`.
- `OTP_PROOF`: `{ methods: ['otp'] }`. It is the proof an armed account must have given in its fresh session.
- Profile routes: `GET /` (`getAccount`), `PUT /` and `PATCH /` (`replaceAccount`/`updateAccount`, both with `uploadLimiter` and `upload.image()`).
- Email change routes:
  - `POST /email-change` is gated by `requireFreshAuthWhen(callerHasTwoFactor, 'sensitive', OTP_PROOF)`, then `requireFreshAuth('sensitive')`, then `signedInCredentialLimiters`.
  - `DELETE /email-change` cancels a pending change.
  - `POST /email-change/resend` resends the link.
- `DELETE /`: calls `deleteAccount`, behind `requireFreshAuth('critical')` plus the conditional OTP gate.
- `POST /restore`: calls `postAccountRestore`, behind `credentialLimiters`.
- `POST /login`: `credentialLimiters`, then `loginChallengeGate`, then `postLogin`.
- `POST /signup`: `signupLimiters`, `mailRecipientLimiter`, `humanChallengeGate`, `idempotencyKey`, then `postSignup`. It is JSON only, with no upload middleware.
- Password routes:
  - `POST /password/reset` uses `resetRequestLimiters`, `mailRecipientLimiter` and `humanChallengeGate`.
  - `POST /password/reset/confirm` uses `credentialLimiters`.
  - `POST /password` is gated by the conditional sensitive-tier fresh-auth check, then `signedInCredentialLimiters`.
  - `POST /password/check` uses `passwordCheckLimiters` and needs no auth.
- Re-auth routes: `GET /reauth` (`isAuth` only), `POST /reauth`, and `POST /reauth/methods/:method/send` (`accountCodeSendLimiter`).
- `POST /refresh`: `requireAllowedOrigin`, then `getRefreshToken`. It is a POST because it rotates the token.
- Other controllers imported for routes beyond the visible part: logout and logout-everywhere, sessions (`getSessions`, `deleteSession`, `postSessionTouch`, `getSession`), 2FA setup/confirm/send/remove/disable/backup codes, email verification, email-change confirm/undo, account export, login 2FA and login restore, and OAuth links, start and callback.

## Relationships
- `@kernel/middlewares/authorizations`: provides `getAuth`, `isAuth`, `requireFreshAuth` and `requireFreshAuthWhen`.
- `@infrastructure/http/middlewares/*`:
  - `cache` supplies `noStore`.
  - `origin` supplies `requireAllowedOrigin`.
  - `rate-limit` supplies `uploadLimiter`.
  - `upload` supplies the `upload` middleware used for image uploads on `PUT`/`PATCH /`.
  - `idempotency` supplies `idempotencyKey`.
  - `human-challenge` supplies `humanChallengeGate`.
- `./rate-limits` and `./mail-budget`: module-local limiters (`credentialLimiters`, `signedInCredentialLimiters`, `signupLimiters`, `resetRequestLimiters`, `passwordCheckLimiters`, MFA limiters, `accountCodeSendLimiter`, `loginChallengeGate`, `mailRecipientLimiter`).
- `./controllers/*`: each handler is a separate file, including `get-account`, `delete-account`, `delete-email-change`, `delete-session`, `delete-oauth-link`, `get-2fa`, `get-account-export` and `get-oauth-callback`.

## Notes
- `noStore` is mounted once on the router so no route can omit it. It also covers `GET /account`. `setCache` replaces `Cache-Control`, so `noStore` marks the response and `setCache` refuses to run on a marked one.
- Middleware order matters. `isAuth` must run before `signedInCredentialLimiters`, because that budget is per account and the body names no account. The same applies to `/reauth`.
- `signupLimiters` and `resetRequestLimiters` are used instead of `credentialLimiters`, because these routes succeed with a 201 or 200, and `credentialLimiters` skips successful requests.
- `/password/check` has its own limiters because its body has no email or username.
- `loginChallengeGate` and `humanChallengeGate` are rung 3 and off by default. The login gate only engages once the identity or block budget is mostly spent.
- `GET /reauth` and the re-auth send route deliberately skip fresh-auth, because they are how a stale session gets fresh.
- Cancelling or resending an email change needs no fresh-auth. `PUT`/`PATCH /` also need none, since those fields are not a sign-in or recovery channel.
- Per the header, the session-eviction routes `DELETE /sessions` and `DELETE /sessions/:sessionId` also require fresh auth. Those routes are past the visible part of the file.
