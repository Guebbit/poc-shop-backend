---
source: src/modules/account/services/password.ts
generated_at: 2026-12-14T11:39:24.831035+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/password.ts

## Purpose
Implements changing an account's password. It holds the password write that both the signed-in change flow and the reset flow share. It also holds the signed-in change itself, which checks the current password first. Reset links are handled elsewhere, in `./password-reset`.

## Key elements
- `validatePasswordChange(password, passwordConfirm)` validates a new-password pair without touching the user. It reuses `SignupBody.shape.password` for the bounds and adds a match check on `passwordConfirm`. It returns a `ResponseErrorItem[]`, which is empty when the pair is acceptable. It is split out so `reset-confirm` can validate before spending the one-time reset token.
- `passwordChange(user, password, passwordConfirm)` is the check-then-write for the authenticated change. It does these steps in order:
  1. Validate the pair, rejecting with 422 on errors.
  2. Run the breached-password check, rejecting with 422 if it fails.
  3. Run `passwordWrite` inside `withTransaction`.
  4. Call `nudgeOutbox()` if the cause announces.
  5. Run `afterPasswordWrite`.
  
  Database errors are mapped through `rejectDatabaseEnvelope('auth', …)`. It is marked `@internal` and is meant to be reached only through `passwordChangeWithCurrent`.
- `passwordWrite(user, password, beforeSave, cause)` returns a function that takes a transaction session. It runs the optional `beforeSave` mutation, then sets the password and bumps the session epoch through `accountUserService`. If `announces(cause)` is true, the write goes through `announceWithin`, which adds an `account.sessions_revoked` outbox row built by `sessionsRevokedAnnouncement`. The caller must wake the outbox relay after the commit.
- `afterPasswordWrite(saved, cause)` runs `revokeFor(cause, saved.id)` after the commit. This deletes session rows and pending links. It returns `generateSuccess(saved)`.
- `passwordChangeWithCurrent(userId, currentPassword, password, passwordConfirm, context)` is the public signed-in entry point. It validates the new pair first, then calls `verifyOwnPassword`, then calls `passwordChange`. It records an audit entry (`AUTH_PASSWORD_CHANGED`, with outcome success or failure). On success it sends a password-changed notice.
- `notifyPasswordChanged` (not exported) queues a "password changed" email through `sendAccountMail`. It is fire-and-forget, and a failure is logged as a warning.
- `PasswordCause` (type) is `'password-change' | 'password-reset'`, taken from `RevocationCause`.

## Relationships
- **`../domain/revocation`**: supplies `announces()` and the `RevocationCause` type.
- **`@kernel/outbox`**: supplies `announceWithin` and `nudgeOutbox`, which write and wake the `account.sessions_revoked` event.
- **`@infrastructure/runtime/database`**: supplies `withTransaction`.
- **`./breached-passwords`**: supplies `assertPasswordNotBreached`.
- **`./login`**: supplies `verifyOwnPassword`, which checks the current password.
- **`./mail`** and **`../emails`**: `sendAccountMail` queues the notice. `passwordChangedEmail`, `recipientLocale` and `greetableName` build it.
- **`../audit`** and **`@infrastructure/observability/audit`**: the audit action constant and `recordAudit`.
- **`@infrastructure/http/response`** and **`@infrastructure/http/errors`**: build the success and reject envelopes (`generateSuccess`, `generateReject`, `validationErrors`) and map database errors (`rejectDatabaseEnvelope`).
- **`@infrastructure/i18n`**: `t()` supplies the translated "passwords don't match" message.
- **`@infrastructure/adapters/logger`**: logs a failed notice.
- **`services/index`**: listed as a neighbor. This file does not use it in the visible code.
- **`@infrastructure/i18n/context`**: listed as a neighbor. This file does not use it in the visible code.

## Notes
- A wrong current password returns 422 with translated copy, not 401. A 401 would look like an expired session to client interceptors and log out a valid session.
- The new pair is validated before the current password is verified. A mistyped confirmation then avoids a bcrypt compare.
- The write saves first and revokes second. A revoke followed by a failed write would log everyone out for nothing.
- Revoking after the commit is housekeeping. The bumped session epoch already refuses old tokens, so `revokeFor` failures are logged and do not become a 500.
- The reset flow runs its own breach check in `resetWith`, so `passwordChange` does not run one for it.
- The notification email is sent even if queueing fails. The failure is only logged and the change still succeeds.
- The caller re-issues its own session after `passwordChangeWithCurrent`. The doc comments point to `postPasswordChange` and `issueSession`.
