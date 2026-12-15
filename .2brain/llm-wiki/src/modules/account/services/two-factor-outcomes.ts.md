---
source: src/modules/account/services/two-factor-outcomes.ts
source_sha256: aecc18d4a9ddf586858248cc8e54718f214e6b5d26e52d21f9cfa9e3188c8045
context_sha256: 4c31f60c6725d1d9ed2e378df5b1ecf4bc0449fd2b69fcc87456130bbb86ad6e
generated_at: 2026-12-14T11:42:26.023978+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/two-factor-outcomes.ts

## Purpose
Internal helper module for the two-factor flows. It holds what those flows "say back": audited outcomes, standard refusals (wrong code, locked, factors off, resend too soon), fire-and-forget email notices, and the public summary of a 2FA method. It has no flow of its own. It also contains the shared "deliver a code" routine used by both the login challenge and signed-in endpoints.

## Key elements
- `notifyChange(user, change, method, context)`: emails the account holder that their second factors changed. It is fire-and-forget, and a queue failure is only logged as a warning.
- `notifyBackupCodeUsed(user, context, use)`: emails that a backup code was used. It includes the remaining backup-code count and is also fire-and-forget.
- `notifyLocked(user, context, total)`: emails that wrong codes locked 2FA checks. It names the wait, and it says whether the app and emailed codes are now off (`total >= MFA_MAX_TOTAL_FAILURES`).
- `ProofNote`: a mutable `{ byBackupCode }` note. A code check fills it in, and `audited` reads it after the outcome resolves.
- `audited(outcome, context, action, method, proof?)`: calls `recordAudit` with a success or failure outcome and returns the result unchanged. Failures are audited too. Backup-code use is recorded as `metadata.factor = BACKUP_CODE_FACTOR`.
- `saveSpent(user)`: persists a user's modified 2FA methods via `accountUserService.persistTwoFactorMethods`. It writes nothing if the document is unmodified. A lost race (`isLostRace`) is logged and swallowed, and other errors are rethrown.
- `rejectWrongCode(user)`: calls `saveSpent`, then returns a 422 with the wrong-code message.
- `rejectFactorsOff()`: returns a 422 with the `TWO_FACTOR_FACTORS_OFF` code. It is 422 rather than 429 because waiting does not help, and only a backup code works again.
- `rejectLocked(user, now?)`: returns a 429 via `generateRateLimited`. The retry-after comes from `mfaLockedUntil` when it is still in the future. Otherwise it comes from `lockLengthMs(user.mfaTotalFailures)`.
- `summarize(handler, user)`: builds a `TwoFactorMethodSummary` with `method`, `delivers`, an optional `target`, and `resendAfter` for delivered methods. It deliberately omits `enrolledAt`.
- `tooSoon(seconds)`: binds this flow's `TWO_FACTOR_RESEND_TOO_SOON` code and message onto `resendTooSoon`.
- `armedEntries(user)`: the account's enrolled factors (those with `enrolledAt`), in registry order.
- `deliverArmedCode(user, method, context, { pending })`: sends a code through one armed, delivered method. With `pending`, it also serves a pending enrolment whose code is still live. Its refusals are:
  - 422 for an unknown or unarmed method, or a method that cannot send.
  - 422 "setup expired" for a pending method whose code is gone, expired or burned.
  - The resend cooldown response while `deliveryCooldownRemaining` is above zero.
  - The send itself is `target.handler.send(user, target.entry, context)`. The rest of the function is not shown.

## Relationships
- **Responses and i18n:** uses `generateReject`, `generateRateLimited` and `generateSuccess` from `infrastructure/http/response`, and `t` from `infrastructure/i18n` for every user-facing message.
- **Audit:** `recordAudit` and `AuditAction` come from `infrastructure/observability/audit`. `BACKUP_CODE_FACTOR` comes from `modules/account/audit`.
- **Mail:** builds mail content with `twoFactor*Email`, `recipientLocale` and `greetableName` from `../emails`, and sends it through `sendAccountMail` in `./mail`.
- **Logging:** `infrastructure/adapters/logger` records warnings when a mail cannot be queued or a write finds the account gone.
- **Persistence:** `isLostRace` from `infrastructure/persistence/versioning` is used in `saveSpent`. `accountUserService` (`@modules/users/friends/account`) does the write.
- **Cooldown:** `resendTooSoon` from `../cooldown` backs `tooSoon`.
- **Time:** `MINUTE_MS` from `domain-primitives/time` converts the lock length to minutes for the lock mail.
- **Two-factor registry:** imports `orderedEntries`, `checkDeliveredCode`, `deliveryCooldownRemaining`, `lockLengthMs`, `DELIVERED_CODE_RESEND_SECONDS`, `MFA_MAX_TOTAL_FAILURES` and `TwoFactorMethodHandler` from `../two-factor`.
- **Sibling services:** `reauth.ts`, `two-factor-challenge.ts`, `two-factor-enrollment.ts`, `two-factor-lockout.ts` and `src/infrastructure/i18n/context.ts` are graph neighbors, but this file's visible imports do not reference them. The challenge, enrollment and lockout flows are presumably the callers of these helpers, though that is not visible here.

## Notes
- The audit metadata key is `factor`, not `backupCode`, because the audit scrubber redacts any key containing "backupcode".
- `summarize` omits `enrolledAt` on purpose. The login step is answered by someone who has proved only a password. `twoFactorStatus` adds it for the authenticated owner.
- `deliverArmedCode` answers an unarmed method and an unknown one identically, so a wrong guess teaches nothing. It enforces the cooldown itself, not only through the route's rate limiter.
- `saveSpent` skips the write when nothing changed, so bursts of wrong TOTP codes do not collide with each other or with the one right code.
- `RESEND_TOO_SOON_CODE` is module-private, and clients read it from the response.
- `hasLiveCode` (not exported) calls `checkDeliveredCode(entry, '')` and treats a `'match'` or `'miss'` verdict as live.
