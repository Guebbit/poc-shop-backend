---
source: src/modules/account/services/reauth.ts
source_sha256: fbde0761ae02bb022c197375e861db7b4eee761f4da24a8fe6e6b24d2623bf0d
context_sha256: 9a7887478cdcafc1e74fcfcd09b296010484775887585579c5f7589b4893abb2
generated_at: 2026-12-19T11:16:26.620748+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/reauth.ts

## Purpose
Implements step-up re-authentication: deciding which methods an account can use to prove "it is still me", mailing a step-up code to accounts with no password, and verifying the proof behind `POST /account/reauth`. A password account proves its password. An OAuth-only account proves control of its verified mailbox with a mailed code. The file only decides. Re-minting the session (a fresh `auth_time`) is the controller's job.

## Key elements
- `amrAfterReauth(method, otpProven)`: returns the session's new `amr` list. It contains only what this re-authentication proved (`password` or `email`, plus `otp` if a second factor was verified in the same call). Proofs from the login are not carried over.
- `ReauthProven`: the success payload, `{ amr: string[] }`.
- `reauthMethods(userId)`: backs `GET /account/reauth`. It returns the methods the account can currently use.
- `sendReauthCode(userId, method, context)`: backs `POST /account/reauth/methods/{method}/send`.
  - It rejects with 422 for `password` or any method the account cannot use.
  - It applies a delivery cooldown and answers `tooSoon` while it runs.
  - Otherwise it mails a code and audits the attempt (`AUTH_REAUTH_CODE_SENT`).
- `reauth(userId, proof, context)`: the verification half of `POST /account/reauth`.
  - It proves the primary method, then the optional second-factor `otp`.
  - It audits the attempt (`AUTH_REAUTHENTICATED`).
  - It returns only `{ amr }` to the caller.
- Internal helpers:
  - `methodsOf`: `['password']` if the user has a password. Otherwise `['email']` if the user has `verifiedAt` and `twoFactorMethod('email')` is available. Otherwise `[]`.
  - `deliverCode`: sets `user.reauthCode`, mails the code, then persists its digest via `accountUserService.armReauthCode`.
  - `passwordMatches`: verifies the typed password against the stored hash. It returns false if the account has no password.
  - `codeMatches`: checks the typed code with `verifyDeliveredCode`.
  - `proveMethod`: refuses a method the account does not have before comparing anything. It then checks the password or code and rejects with 422 on a wrong one.
  - `proveOtp`: runs only after the primary method passed. It calls `proveSecondFactor` when `proof.otp` is present, and notifies when a backup code was used.

## Relationships
- **Account lookup and storage**: `withOwnAccount` (`./caller`) loads the caller's account for every entry point. `accountUserService` (`@modules/users/friends/account`) verifies passwords and arms the reauth code.
- **Responses and errors**: `generateSuccess` and `generateReject` (`infrastructure/http/response`) build the envelopes. `rejectDatabaseEnvelope('auth', …)` (`infrastructure/http/errors`) answers storage failures.
- **i18n**: `t` (`infrastructure/i18n`) supplies the localized rejection messages for the reauth flow (method unavailable, no password, wrong password, wrong code).
- **Audit**: `recordAudit` (`infrastructure/observability/audit`) records events. `accountAuditActions` and `BACKUP_CODE_FACTOR` come from `../audit`.
- **Email**: `reauthCodeEmail` (`../emails`) is the mail template. `deliverEmailCode` (`../two-factor/methods/email`) sends it.
- **Two-factor code handling**: `cleanTypedCode`, `deliveryCooldownRemaining`, `twoFactorMethod` and `verifyDeliveredCode` come from `../two-factor`.
- **Second-factor outcomes**: `proveSecondFactor` (`./two-factor-lockout`) verifies the `otp`. `notifyBackupCodeUsed` and `tooSoon` come from `./two-factor-outcomes`.
- **Session proof**: `AMR` (`../domain/session-proof`) supplies the `amr` constants.
- **Tests**: `src/modules/account/tests/unit/reauth-policy.test.ts` covers this policy.

## Notes
- A password account cannot be passed with a mailed code, and a passwordless account cannot be passed with a password. `sendReauthCode` refuses password accounts so the route cannot mail unrequested codes.
- The `email` `amr` value is this app's own. `otp` is reserved for a real second factor, and a mailed step-up code is not one.
- Omitting `otp` is not a failure. The session just earns no `otp`, and a route that demands one asks again.
- The `otp` check runs only after the primary proof succeeds, so a caller without the password cannot spend second-factor attempts.
- The mail is queued before the digest is persisted, so a refused queue leaves no code armed.
- The audit metadata uses the key `factor` instead of `backupCode`, because the audit scrubber redacts keys containing "backupcode". The `byBackupCode` flag is used only for the audit and is stripped from the response.
- This is not `login`'s path. It has no dummy-compare for timing, because the access token already identifies the caller. It also does not re-check the active/deleted gate that `isAuth` already ran.
