---
source: src/modules/account/services/password.ts
generated_at: 2026-12-15T06:09:49.262257+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/password.ts

## Purpose
Implements changing an account's password. It holds the shared write used by both the signed-in change flow and the reset flow. It also holds the signed-in change that verifies the current password first. Reset links themselves live in `./password-reset`.

## Key elements
- `validatePasswordChange(password, passwordConfirm)` validates a new-password pair without touching the user. It reuses `SignupBody.shape.password` for the bounds and adds a match check on `passwordConfirm`. It returns UI-facing error items, or an empty array if the pair is acceptable. It is separate so `reset-confirm` can validate before spending its one-time token.
- `passwordChange(user, password, passwordConfirm)` is `@internal`. It validates the pair, then runs the breach check (`assertPasswordNotBreached`). It then writes the password in a transaction with cause `'password-change'`. After the commit it nudges the outbox if the cause announces, and calls `afterPasswordWrite`. It does no check of the current password. Database errors go through `rejectDatabaseEnvelope('auth', …)`.
- `passwordWrite(user, password, beforeSave, cause)` is `@internal`. It returns a function that takes a `ClientSession` and can be passed to a transaction. It runs the optional `beforeSave` mutation, then `accountUserService.setPassword`, then `bumpSessionEpoch`. If `announces(cause)` is true, it wraps the write in `announceWithin` so an `account.sessions_revoked` outbox row is written in the same transaction.
- `afterPasswordWrite(saved, cause)` runs after commit. It calls `revokeFor(cause, saved.id)` to delete session rows and pending links, then returns `generateSuccess(saved)`.
- `passwordChangeWithCurrent(userId, currentPassword, password, passwordConfirm, context)` is the signed-in entry point. It validates the new pair first, then checks the current password with `verifyOwnPassword`, then calls `passwordChange`. It records an audit entry (`AUTH_PASSWORD_CHANGED`, success or failure). On success it sends a password-changed email without waiting for it.
- `notifyPasswordChanged` (private) queues the notice through `sendAccountMail`. If queuing fails, it logs a warning with `logger.warn` and does not fail the change.
- `PasswordCause` (type) is `'password-change' | 'password-reset'`, taken from `RevocationCause`.

## Relationships
- `../domain/revocation`: supplies `RevocationCause` and `announces(cause)`, which decides whether the outbox event is written.
- `./revocation` (not in the neighbor list): supplies `revokeFor` and `sessionsRevokedAnnouncement`.
- `@kernel/outbox` and `infrastructure/runtime/database`: `announceWithin`, `nudgeOutbox` and `withTransaction` provide the transactional outbox write and the relay wake-up after commit.
- `./breached-passwords`: `assertPasswordNotBreached` rejects breached passwords with 422.
- `./login`: `verifyOwnPassword` checks the current password.
- `./mail` and `../emails`: `sendAccountMail`, `passwordChangedEmail`, `recipientLocale` and `greetableName` build and queue the notification.
- `../audit` and `infrastructure/observability/audit`: `accountAuditActions` and `recordAudit` log the change attempt.
- `infrastructure/http/response` and `infrastructure/http/errors`: `generateSuccess`, `generateReject`, `validationErrors` and `rejectDatabaseEnvelope` build the response envelopes.
- `infrastructure/i18n`: `t` translates the "passwords don't match" message.
- `infrastructure/adapters/logger`: logs mail-queue failures.
- `infrastructure/i18n/context` and `services/index.ts` are graph neighbors, but this file does not import them directly.

## Notes
- A wrong current password returns 422, not 401. A 401 would look like an expired session to client interceptors and log out a valid session.
- Save first, revoke second. A revoke that ran before a failed password write would log everyone out for nothing.
- Session rows are removed after the commit. Stale tokens are already refused because the session epoch was bumped, so a `revokeFor` failure is logged and does not become a 500.
- The reset flow runs its own breach check in `resetWith`. `passwordChange` only checks breaches for the signed-in change.
- The caller of `passwordChangeWithCurrent` re-mints its own session afterwards (`postPasswordChange`, `issueSession`).
- Validation comes before the current-password check, so a mistyped confirmation avoids a bcrypt compare.
