---
source: src/modules/account/services/password-reset.ts
source_sha256: 307cd516acfbe17f47466ad54f4710d104dd74df08bc81651e258f05edcd091c
context_sha256: 98bc10fe8453419da2aec588d19b4d57b7af32adcdcce7acf2a7780cd1f85f21
generated_at: 2026-12-14T11:39:03.233710+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/password-reset.ts

## Purpose
Completes a password reset from its mailed link. It finds the live reset token, validates and breach-checks the new password, then spends the token and writes the password in one transaction, and finally notifies the account owner. Requesting the link lives elsewhere (`./password-reset-request`).

## Key elements
- `completePasswordReset(token, password, passwordConfirm, context, termsAccepted?)` — the only export, backing `POST /account/password/reset/confirm`. It runs these steps in order:
  1. Validate the password pair. A bad pair gives a 422.
  2. Find the live token.
  3. Call `resetWith`.
  4. Map any thrown error through `rejectDatabaseEnvelope('auth', …)`.
- `resetWith` — runs after the link is found.
  - It requires the Terms tick (`termsAccepted === true`) when the user has no `termsAcceptedAt`. Otherwise it returns a 422 field error on `termsAccepted`.
  - It runs `assertPasswordNotBreached`.
  - It calls `spendThen(PASSWORD_RESET_TOKEN_TYPE, token, passwordWrite(...))` to spend the token and write the password together.
  - On success it calls `afterPasswordWrite` and then `afterReset`. If the spend returns nothing, it returns the refused-link reject.
- `markResetCompleted(user)` — the mutation applied in the same write:
  - It clears `mfaFailures` and `mfaLockedUntil`, but not `mfaTotalFailures`.
  - It marks the address verified through `markVerified`.
  - It applies `termsAcceptance()` if the account has no Terms record.
- `afterReset` — post-success side effects. It records an `AUTH_PASSWORD_RESET_COMPLETED` audit row and sends a confirmation email. Both are fire-and-forget.
- `resetLinkRefused` — the 422 for dead links, built with `refuseLink(context, 'password_reset', 'account.reset.token-not-found')`.

## Relationships
- `./tokens`: `findLiveToken` does the read-only lookup, `spendThen` does the atomic delete plus write, and `refuseLink` builds the audit-trailed refusal.
- `./password`: `validatePasswordChange`, `passwordWrite` and `afterPasswordWrite` handle validation, the write, and post-write work.
- `./breached-passwords`: `assertPasswordNotBreached` returns the breach errors.
- `./verification`: `markVerified` marks the address verified.
- `../consent-record`: `termsAcceptance()` supplies the Terms record.
- `./caller` and `../audit`: `recordAccountAudit` writes the audit row, using `accountAuditActions`.
- `../emails` and `./mail`: `resetConfirmEmail`, `recipientLocale` and `greetableName` build the mail. `sendAccountMail` sends it.
- `@infrastructure/http/response` and `errors`: `generateReject`, `fieldError` and the response types shape results. `rejectDatabaseEnvelope` handles database errors.
- `@infrastructure/i18n`: `t` supplies the translated error messages.
- `@infrastructure/adapters/logger`: logs a warning when the audit write fails.
- It also imports `PASSWORD_RESET_TOKEN_TYPE` from `../token-types`.

## Notes
- Order matters. Everything before the token spend is a read, so a refused password (mismatch, missing Terms tick, breached) never burns the link. The atomic spend settles two simultaneous uses of one link.
- Unknown, expired and already-used links all return the same 422 on purpose.
- The Terms check happens only after the token is found, so only the holder of a live token sees that refusal.
- The audit row and confirmation email are fire-and-forget. A failure there is logged or swallowed and never turns a successful reset into an error.
- The confirmation mail uses the user's own locale first. The request's `Accept-Language` is only the fallback, because reset links are often opened on shared devices.
- `oauthAccounts` is `select: false`, so it may be absent on a loaded user. The code treats that as "no providers" with `?? []`, and an ESLint disable comment covers the type mismatch.
- A completed reset clears the 2FA lock window, since someone who can read the mailbox already has the recovery path.
