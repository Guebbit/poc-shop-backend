---
source: src/modules/users/services/credentials.ts
source_sha256: 8342e800f71b4166fab3a41a2171c5d725757ccf8f58dc3068bb1b0b1a3e7075
context_sha256: 8d8b860e700a6501456bc8308850205578b65e06ff95ae2f1d98781e0243decb
generated_at: 2026-12-14T14:39:26.780184+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/credentials.ts

## Purpose
The write side of the `account` end of the users shared kernel. It holds narrow, single-purpose mutations of credential-related user fields: password, session epoch, email verification and change, inactivity warning, and two-factor state. Each is a document-level operation that persists through `userRepository`. The calling flows (`account`) own the policy checks, such as weak-password checks, collision checks, and proving the second factor.

## Key elements
- `clearDeliveredCode(entry)`: clears every field in `DELIVERED_CODE_FIELDS` on a loaded entry.
- `setPassword(user, password, session?)`: assigns the password. It saves with `userRepository.save` if any modified path falls outside `password`, `mfaFailures` and `mfaLockedUntil`. Otherwise it uses `saveWithoutEdit`.
- `markSessionsEnded(user, at?)`: moves `tokensValidAfter` forward on the loaded document and never backwards. The caller saves it.
- `markEmailVerified(user, session)`: stamps `verifiedAt` and saves in the caller's transaction.
- `applyEmailChange(user, newEmail, session)`: swaps `pendingEmail` into `email` and stores `previousEmail` for the undo link. It stamps `verifiedAt`, ends sessions, and saves with an outbox announcement.
- `restorePreviousEmail(user, session)`: puts `previousEmail` back (the undo action) and announces the change. It rejects with a duplicate-key error if another account has taken the address.
- `cancelPendingEmail(user, session?)`: clears `pendingEmail` and saves.
- `setPendingEmail(user, email)`: parks a requested address as `pendingEmail` without touching `email`.
- `markInactivityWarned(user)`: stamps the warning through `userRepository.markInactivityWarned`, so the reaper does not warn twice.
- `adoptTwoFactorOutcome(user, outcome, options)`: copies a two-factor write's outcome onto the loaded document and settles it, so the paths no longer read as modified.
- `persistTwoFactorWrite(user, options)`: runs `writeTwoFactorOutcome`, then adopts the outcome.
- `writeTwoFactorOutcome(user, options, session?)`: plans the write with `planTwoFactorWrite`. An empty write answers from the in-memory copy without touching the database. Otherwise it calls `userRepository.writeTwoFactor` and throws `DocumentNotFoundError` if the account is gone.
- The file also contains a function that parks a pending authenticator secret beside the armed one. The visible content cuts off before its definition.
- Private `saveAnnouncingEmail` and `NOT_AN_EDIT_PATHS` support the email and password functions.

## Relationships
- `src/modules/users/repository.ts` (`userRepository`): every persistence call goes through it (`save`, `saveWithoutEdit`, `writeTwoFactor`, `markInactivityWarned`). It also exports `ACTIVITY_THROTTLE_MS` and `MfaLockPolicy`, which this file imports.
- `src/modules/users/two-factor-write.ts`: supplies the planning and settling helpers (`planTwoFactorWrite`, `isEmptyWrite`, `settleTwoFactorWrite`, `markEntryWritten`) and the option and outcome types.
- `src/kernel/outbox.ts` (`announceWithin`) and `src/modules/users/events.ts` (`USER_PROFILE_CHANGED`): email changes and restores write an outbox row for the profile-changed event inside the caller's transaction.
- `src/modules/users/model.ts`: provides `UserDocument`, `DELIVERED_CODE_FIELDS` and the related types.
- `src/modules/users/friends/account.ts`: the code comments say `account` has already proved the second factor before calling the two-factor writes here.
- The other neighbors (`src/modules/users/services/index.ts`, `activation.ts`, `own-account.ts`, `remove.ts`, and the `mark-sessions-ended` and `conditional-writes-core` tests) sit alongside this file in the graph. The visible content does not show how they use it.

## Notes
- The email and verification operations are document-only. Promoting an `unverified` role, ending sessions (outside `applyEmailChange`), and purging links or session rows are the caller's job.
- `setPassword` deliberately uses `saveWithoutEdit` for a plain password change, so an open form does not get a 412. A reset also re-stamps `verifiedAt`, which counts as an edit.
- `applyEmailChange` guards the `previousEmail` assignment because the driver may retry the transaction, by which point `email` already holds the new value.
- `writeTwoFactorOutcome` throws the same `DocumentNotFoundError` that Mongoose's `save` raises, so `isLostRace` treats both alike.
- Inside a retried transaction, use `writeTwoFactorOutcome`, then call `adoptTwoFactorOutcome` after the commit.
