---
source: src/modules/account/services/password.ts
source_sha256: e3bdba75703df8b12f59cc3e0fee2187a2be8bd248f78debbd264172d0841e1f
context_sha256: fcfd92c39c72f1b973dc85553a6ef9c07a18803462e3dd0082dd616213d8330b
generated_at: 2026-12-19T11:16:05.780886+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/password.ts

## Purpose
Implements changing an account's password. It holds the shared password-write logic used by both the signed-in change flow and the reset flow (reset links live in `./password-reset`). It also holds the signed-in change that first proves the current password.

## Key elements
- `validatePasswordChange(password, passwordConfirm)` validates a new-password pair without touching the user. It reuses `SignupBody.shape.password` for the bounds and adds a match check on `passwordConfirm`. It returns UI-facing `ResponseErrorItem[]`, which is empty when the pair is acceptable. It is split out so `reset-confirm` can validate before it spends its one-time token.
- `passwordChange(user, password, passwordConfirm)` is `@internal`. It validates the pair, then rejects a breached password with a 422. After that it runs `passwordWrite` inside `withTransaction`. It then calls `nudgeOutbox()` if `announces('password-change')`, and finally runs `afterPasswordWrite`. Database errors go through `rejectDatabaseEnvelope('auth', …)`. It does not check the current password.
- `passwordWrite(user, password, beforeSave, cause)` is `@internal`. It returns a transaction step (`(session) => Promise<UserDocument>`). The step runs the optional `beforeSave` mutation, then `accountUserService.setPassword`, then `bumpSessionEpoch`. If `announces(cause)` is true, it wraps the writes in `announceWithin` so an `account.sessions_revoked` outbox row is written in the same transaction (`sessionsRevokedAnnouncement`). The reset flow reuses it, and its caller must wake the outbox relay after commit.
- `afterPasswordWrite(saved, cause)` runs after commit. It calls `revokeFor(cause, id)` to delete session rows and pending links, then returns `generateSuccess(saved)`.
- `passwordChangeWithCurrent(userId, currentPassword, password, passwordConfirm, context)` is the public signed-in change. It validates the pair first, then calls `verifyOwnPassword`, then `passwordChange`. It records an `AUTH_PASSWORD_CHANGED` audit entry with a success or failure outcome. On success it sends a "password changed" notice.
- `notifyPasswordChanged` (private) queues the notice email through `sendAccountMail`. It is fire-and-forget, and a failure is only logged as a warning.
- `PasswordCause` (private type) is `'password-change' | 'password-reset'`, taken from `RevocationCause`.

## Relationships
- `../domain/revocation` supplies `announces` and the `RevocationCause` type.
- `./revocation` supplies `revokeFor` and `sessionsRevokedAnnouncement`.
- `@kernel/outbox` supplies `announceWithin` and `nudgeOutbox`, which publish the revocation event transactionally.
- `@infrastructure/runtime/database` supplies `withTransaction`.
- `./breached-passwords` supplies `assertPasswordNotBreached`.
- `./login` supplies `verifyOwnPassword`, which checks the current password.
- `./mail` supplies `sendAccountMail`. `../emails` supplies `passwordChangedEmail`, `recipientLocale` and `greetableName`.
- `../audit` supplies `accountAuditActions`. `@infrastructure/observability/audit` supplies `recordAudit`.
- `@infrastructure/http/response` supplies `generateSuccess`, `generateReject` and `validationErrors`. `@infrastructure/http/errors` supplies `rejectDatabaseEnvelope`.
- `@infrastructure/i18n` supplies `t` for the mismatch message.
- `@infrastructure/adapters/logger` supplies `logger`, used for the failed-notice warning.
- `@modules/users/friends/account` supplies `accountUserService`, which does the actual password and epoch writes.
- Per the comments, `reset-confirm` calls `validatePasswordChange` and `passwordWrite`. The reset flow does its own breach check in `resetWith`. `postPasswordChange` and `issueSession` re-mint the session after a change.

## Notes
- A wrong current password is a 422 with translated copy, not a 401. A 401 would look like "session expired" to client interceptors and log out a valid session.
- The new pair is validated before the current password is verified. Both are pure reads, but this way a typo in the confirmation skips the bcrypt compare.
- Ordering is save first, revoke second. Revoking before a failed write would log everyone out for nothing.
- `revokeFor` failures are logged rather than returned as a 500, because the bumped session epoch already refuses old tokens.
- `passwordChange` and `passwordWrite` apply no authorization. Only `passwordChangeWithCurrent` (and the verified reset flow) should reach them.
