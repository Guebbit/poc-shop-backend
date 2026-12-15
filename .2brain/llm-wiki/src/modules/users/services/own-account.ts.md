---
source: src/modules/users/services/own-account.ts
source_sha256: 1b2b16fca5a0c5d69f798d72b21fd575c10fbbe3e2024c125501d350ef5d7b7a
context_sha256: bccd4285e8cb0efe8292b2c75b5c31a876107f59fac16a1c7f2fd2a731fb59ae
generated_at: 2026-12-14T14:40:21.988863+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/own-account.ts

## Purpose
Provides the "doors" through which the `account` module reaches the user record for cases the admin doors (`updateById`, `removeById`) can't serve: the owner editing their own profile, the owner's scheduled deletion (lock, restore, purge), the inactivity reaper's two deletes, and the ops erasure-ledger reapply. Each door narrows the raw `update` / `remove` / `erase`, which skip the ban check and staff protection and so stay `@internal`.

## Key elements
- `OwnProfileData`: type of `update`'s data minus `active`, so a profile edit can't ban or unban the account (`role` isn't in `update`'s data either).
- `updateOwnProfile(user, data, alsoInSave?)`: thin wrapper over `update`.
- `softDeleteInactive(user, context)`: reaper soft-delete via `remove`. Rejects if `inactivityWarnedAt` is unset; resolves `false` if the account holds a staff role (checked through `accessService.holdsStaffRole`).
- `eraseInactive(user, context)`: hard-deletes via `erase`; rejects unless `deletedBy === 'reaper'`.
- `scheduleOwnDeletion(user, requestedAt, purgeAt, alsoInTransaction?)`: sets `deletedAt`, `deletedBy: 'owner'` and `purgeAt`, calls `markSessionsEnded` (kills existing tokens), and saves in a transaction together with the optional extra write. It does not go through `remove` and records no audit itself.
- `restoreOwnAccount(user, now, session)`: calls `userRepository.restoreScheduledDeletion` inside the caller's transaction; returns `false` once the purge is due or if another restore won. Sessions stay dead.
- `eraseScheduledDeletion(user, context, now?)`: purge-job erase. Its first write is `claimScheduledErasure` (`purgeAt <= now`), so a concurrent restore wins and this returns `false`.
- `findDueScheduledDeletions(now?)`: lists accounts whose grace has run out, since the repository isn't published.
- `eraseAgain(userId, erasedAt, context)`: system-only. Re-erases an account on a restored database with the original date. Returns `null` if the account is absent, else `{ addresses }`, read via `erasureSubjectOf` and `addressesOf` before the erase.
- `restoreDeletionState(userId, schedule, context)`: system-only. Sets or clears the owner-deletion lock via `setOwnerDeletionState` and audits `SYSTEM_USER_DELETION_LOCK_RESTORED` if it changed. Returns `null` if the account is absent.
- `requireSystemCaller` (private) and the `InTransaction` type (private): the system-caller guard and the extra-write callback type.

## Relationships
- `./update` (`update`, `SaveHook`) and `./remove` (`remove`, `erase`): the raw operations wrapped here.
- `../repository` (`userRepository`): the persistence calls for save, scheduled-deletion restore/claim/find, `findById`, and `setOwnerDeletionState`.
- `./credentials` (`markSessionsEnded`): invalidates sessions when deletion is scheduled.
- `./personal-data-subject` (`erasureSubjectOf`, `addressesOf`): capture the addresses before an erase in `eraseAgain`.
- `@modules/access` (`src/modules/access/index.ts`): supplies `accessService`, used for the staff-role check in `softDeleteInactive`.
- `@infrastructure/runtime/database` (`withTransaction`): transaction in `scheduleOwnDeletion`.
- `@infrastructure/observability/audit` (`recordAudit`) and `../audit` (`usersAuditActions`): audit entry in `restoreDeletionState`.
- `../model` (`UserDocument`), `@types` (`CallerContext`) and `@infrastructure/http/response` (`ResponseSuccess`/`ResponseReject`): types only.
- Per the comments, the callers are `account` (owner flows), the inactivity reaper, the purge job, and `ops:reapply-erasures`.

## Notes
- The reaper can only finish what it started: `eraseInactive` refuses rows soft-deleted by anyone else, such as an admin.
- `eraseScheduledDeletion` and `restoreOwnAccount` take `now` from the app, never the database clock.
- `scheduleOwnDeletion` leaves the grace rule and the audit record to the `account` caller.
- `eraseAgain` and `restoreDeletionState` throw synchronously, not as a rejection, for non-system callers.
