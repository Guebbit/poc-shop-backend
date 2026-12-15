---
source: src/modules/account/services/account-deletion.ts
source_sha256: 0e5d2b9b8bf34bd5080a0c1db7ed9086c8481742f52b077e19316a43f46e6c70
context_sha256: 05553f1a0dccc61ac4424781637dcb8cd36dec4789af18a3af22b0bd18f6a1d9
generated_at: 2026-12-14T11:35:48.611469+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/account-deletion.ts

## Purpose
Implements self-deletion with a grace period for accounts. `DELETE /account` locks the account and promises erasure at `purgeAt`. The owner can cancel through a mailed restore link or by signing in. `./purge-deletions` does the actual erasure. Staff cancel through the `users` module, and this module hears about it as an event.

## Key elements
- `AccountDeletionSchedule` is the response shape, with `requestedAt` and `purgeAt`.
- `RestoreVia` is `'link' | 'sign-in'`, the two ways an owner can cancel.
- `scheduleAccountDeletion(user, context)` does the following:
  - It computes `purgeAt` with `deletionPurgeAt`.
  - It locks the account through `accountUserService.scheduleOwnDeletion`. The erasure-ledger row (`recordSchedule`) is written in the same transaction.
  - It revokes sessions with `revokeFor('deletion-scheduled', …)`.
  - It issues a restore token whose lifetime runs until `purgeAt`.
  - It records an audit row, emits an analytics event, and increments the `scheduled` metric.
  - It sends the "deletion scheduled" email as urgent, without waiting for it.
- `restoreWrites(user, restoredAt)` returns a `(session) => Promise<boolean>` write for a caller's transaction. It calls `restoreOwnAccount` and, only if that restored the account, records the cancellation in the ledger. It resolves `false` if the grace has run out or another restore won. It is marked `@internal` and performs no authorization.
- `finishRestore(user, via, context)` runs after the commit. It removes any live restore tokens, then calls `announceRestored`.
- `announceRestored` is private. It writes the audit row, emits the analytics event (not for staff restores), increments the `canceled` metric, and mails the owner. Link, sign-in and staff restores all go through it so they leave the same trail.
- `restoreAccountByLink(token, context)` backs `POST /account/restore`. It spends the token and restores the account in one transaction through `redeemLiveToken`. It returns a 200 success, or a refusal through `refuseLink` (`account.delete.token-not-found`) if the link is unknown, expired, spent or past `purgeAt`.
- `handleRestoredByStaff(userId, canceledAt)` handles the `user.deletion_canceled` event. It removes restore tokens, records the cancellation in the ledger, loads the user, and announces a `staff` restore under `systemCallerContext('User')`.

## Relationships
- **`@modules/users` (`accountUserService`)** provides the locking and unlocking (`scheduleOwnDeletion`, `restoreOwnAccount`) and `getById`.
- **`./erasure-ledger`** supplies `recordSchedule` and `recordCancellation`.
- **`./revocation`** supplies `revokeFor`, which ends sessions on scheduling.
- **`./tokens`** supplies `issueToken`, `redeemLiveToken`, `refuseLink` and `removeTokens`. `../token-types` supplies `ACCOUNT_RESTORE_TOKEN_TYPE`.
- **`./mail` and `../emails`** supply `sendAccountMail`, the email builders (`deletionScheduledEmail`, `accountRestoredEmail`) and the locale and name helpers.
- **`../config`** supplies `deletionPurgeAt`.
- **`../audit`, `../analytics` and `../metrics`** supply the action names, event names and the `authAccountDeleteTotal` counter. They are used with `recordAudit` from `infrastructure/observability/audit` and `emitAnalyticsEvent` and `buildAnalyticsBase` from `infrastructure/observability/analytics`.
- **`@infrastructure/http/response`** supplies `generateSuccess` and the `ResponseSuccess` and `ResponseReject` types.
- **`@kernel/permissions`** supplies `systemCallerContext`, used for the staff-cancel path.
- The sign-in restore path is not in this file. It is presumably in `./deletion-sign-in` and builds on `restoreWrites` and `finishRestore`, which are exported for that purpose.

## Notes
- **Ordering in `scheduleAccountDeletion`:** the lock and session epoch are saved first, then pending links are removed, then the restore link is minted. A failure after the lock can leave a locked account with no mailed link. The owner can still restore it by signing in.
- **Email sending:** emails are fired with `void sendAccountMail(...)`. The code comment says it never rejects, because `enqueueEmail` logs its own failure.
- **Locale:** the recipient's own locale is preferred, and the request's locale is only a fallback.
- **Analytics consent:** restores have no session, so `announceRestored` uses the account's own `analyticsConsent`, falling back to the context's.
- **Sessions:** restoring does not sign anyone in or revive sessions, because the session epoch moved at lock time stays.
- **Staff restores:**
  - They emit no analytics event.
  - They use the event's `canceledAt`, so a retried handler does not re-date the cancellation.
  - If the account was already erased, there is nobody to tell.
