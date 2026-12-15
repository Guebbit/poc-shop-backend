---
source: src/modules/account/controllers/post-login-2fa.ts
source_sha256: e2a2568e06e4b81732ff1d9ad3d172f97d4a35287f96beceebb85bb9732b7a4d
context_sha256: f82da9bdbff42dfa9c2d079112cca16d00ad3d3fd3b7fcf9d0e2883a5ad39b7d
generated_at: 2026-12-14T11:28:45.749783+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-login-2fa.ts

## Purpose
Express controller for `POST /account/login/2fa`, the second step of a two-factor login. It verifies the challenge issued by `POST /account/login` together with the caller's code. On success it mints a session the same way `postLogin` does for an account with no second factor, or it returns a deletion-pending outcome.

## Key elements
- **`postLoginTwoFactor(request, response)`**: the only export. The flow is:
  1. Parse the body with `LoginTwoFactorBody` via `parseBody`. A parse failure increments the failure metric and returns.
  2. Resolve the challenge from `parsed.challenge`, falling back to `readMfaChallengeCookie(request)`. If neither exists, respond 401 with `account.two-factor.challenge-invalid`.
  3. Capture `provedAt = Date.now()` before the code check.
  4. Call `twoFactorService.verifyLoginChallenge(challenge, code, callerContextOf(request))`. A refused result increments the failure metric and stops.
  5. If `isRestorable(user)` is true (deletion grace), return `buildDeletionPending(...)` with status 200 and no session.
  6. Otherwise call `issueSession` with `remember`, `amr`, `provedAt` and `transport`. Then call `recordLoginSuccess`, build the body with `withAccountView`, and respond with 200.
  7. Any thrown error increments the failure metric and goes to `rejectDatabaseError`.
- On success, `amr` is `withProofs(amr, AMR.otp)`, which gives `['pwd', 'otp']` for a password login.

## Relationships
- **`../services` (`twoFactorService`)**: performs the actual code verification. The service decides which factor, or backup code, matched. The service returns `user`, `amr` and `byBackupCode`.
- **`../services/deletion-sign-in`**: `buildDeletionPending` builds the response for accounts in the deletion grace period.
- **`../oauth/mfa-redirect`**: `readMfaChallengeCookie` and `destroyMfaChallengeCookie`. OAuth-originated challenges are never sent to the client, so they come from this cookie.
- **`../domain/session-proof`**: `AMR` and `withProofs` add the `otp` proof to the authentication methods.
- **`../audit`**: `BACKUP_CODE_FACTOR` is the audit marker recorded when a backup code was used.
- **`../metrics`**: `authTwoFactorChallengeTotal` counts `success` and `failure` outcomes.
- **`../session/*`**: `issueSession`, `withAccountView`, `rememberDevice` and `recordLoginSuccess`.
- **`@infrastructure/http/*`** (`controller`, `request`, `response`, `errors`): `parseBody`, `refused`, `callerContextOf`, `successResponse`, `rejectResponse` and `rejectDatabaseError`.
- **`@infrastructure/i18n`**: `t` provides the localized error message.

## Notes
- The backup-code audit detail uses the key `factor`, not `backupCode`, because the audit scrubber redacts any key containing "backupcode".
- `provedAt` is read before the code check so that a password changed while the check runs refuses the login.
- The challenge cookie is destroyed on both the success and deletion-pending paths. `rememberDevice` runs only on the full-session path, because the login completes only there.
- `parseBody` and `refused` write their own error responses. This file only increments the failure metric in those cases.
