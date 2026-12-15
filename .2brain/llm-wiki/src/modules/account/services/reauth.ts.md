---
source: src/modules/account/services/reauth.ts
source_sha256: fbde0761ae02bb022c197375e861db7b4eee761f4da24a8fe6e6b24d2623bf0d
context_sha256: 9a7887478cdcafc1e74fcfcd09b296010484775887585579c5f7589b4893abb2
generated_at: 2026-12-14T11:40:26.431354+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/reauth.ts

## Purpose
Implements step-up re-authentication: the check that an already-signed-in caller can still prove "it is still me". A password account proves its password. An OAuth-only account has no password, so it proves control of its verified mailbox with a mailed code. The file only decides. Re-minting the session (a fresh `auth_time`) is left to the controller.

## Key elements
- `reauthMethods(userId)`: backs `GET /account/reauth`. It returns `{ methods }`, the methods the account can use now.
- `sendReauthCode(userId, method, context)`: backs `POST /account/reauth/methods/{method}/send`.
  - It rejects with 422 for `password` or for any method the account lacks.
  - It enforces a delivery cooldown and returns `tooSoon` if the cooldown hasn't elapsed.
  - Otherwise it mails a code. It audits the attempt as `AUTH_REAUTH_CODE_SENT`.
- `reauth(userId, proof, context)`: the verification half of `POST /account/reauth`.
  - It proves the named method, then the second-factor `otp` if one was sent.
  - It audits the attempt as `AUTH_REAUTHENTICATED`.
  - It returns only `{ amr }` (the `ReauthProven` shape).
- `amrAfterReauth(method, otpProven)`: returns the new session's `amr`. It contains only what this re-auth proved: the method's value, plus `otp` if a second factor was verified. Proofs from the login are not carried over.
- `ReauthProven`: the interface handed to the controller (`amr: string[]`).
- Internal helpers:
  - `methodsOf`: returns `['password']` if the user has a password. Otherwise it returns `['email']` if the user has `verifiedAt` and `twoFactorMethod('email')` is available. Otherwise it returns `[]`.
  - `deliverCode`: sets `user.reauthCode`, mails via `deliverEmailCode` with `reauthCodeEmail`, then persists the digest with `accountUserService.armReauthCode`.
  - `passwordMatches` and `codeMatches`: check the typed password or code.
  - `proveMethod`: rejects a method the account doesn't have before comparing anything.
  - `proveOtp`: runs the second-factor check.
  - `rejectAuthFailure`: maps storage errors to the shared database envelope.

## Relationships
- `./caller` (`withOwnAccount`): wraps every entry point to load the caller's own account.
- `../domain/session-proof` (`AMR`): supplies the `amr` constants, which `AMR_OF_METHOD` maps to each method.
- `../two-factor` (`delivered-codes`, `delivered-code-verify`): provide `deliveryCooldownRemaining`, `cleanTypedCode`, `twoFactorMethod` and `verifyDeliveredCode`. `deliverEmailCode` comes from `../two-factor/methods/email`.
- `./two-factor-lockout` (`proveSecondFactor`): verifies the optional `otp`.
- `./two-factor-outcomes` (`tooSoon`, `notifyBackupCodeUsed`): build the cooldown rejection and notify when a backup code was used.
- `../audit` (`accountAuditActions`, `BACKUP_CODE_FACTOR`) and `@infrastructure/observability/audit` (`recordAudit`): audit the send and reauth attempts.
- `../emails` (`reauthCodeEmail`): the mail template for the code.
- `@infrastructure/http/response` (`generateSuccess`, `generateReject`) and `@infrastructure/http/errors` (`rejectDatabaseEnvelope`): build the response envelopes and the database-failure rejections.
- `@infrastructure/i18n` (`t`): localizes the rejection messages.
- `accountUserService` (from `@modules/users/friends/account`): verifies the password and arms the stored code.
- `reauth-policy.test.ts` covers this file's policy.

## Notes
- The mailed code uses the same two preconditions as the email second factor: a verified address, and a deployment that can deliver mail.
- `email` is an app-specific `amr` value, not an RFC 8176 one. `otp` is reserved for a real second factor, so a mailed step-up code never earns it.
- The `otp` is checked only after the primary method passes, so a caller without the password or code can't spend second-factor attempts. A body with no `otp` is not a failure. The session just earns no `otp`, and a route that demands one asks again.
- The audit metadata uses the key `factor`, not `backupCode`, because the audit scrubber redacts any key containing "backupcode". The `byBackupCode` flag is stripped from the wire response.
- Unlike `login`, there is no dummy-compare for timing. The caller is already identified by the access token. The active/deletedAt gate has already run in `isAuth`.
- `sendReauthCode` refuses password accounts, so the route can't be used to mail an unwanted code to an account that has a better proof.
- The mail is queued before the write. A queue that refuses leaves nothing armed.
