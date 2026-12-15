---
source: src/modules/users/tests/integration/scheduled-deletion.test.ts
source_sha256: 299faf3b7add0c196c15dc35ecc5d581ab5486e3fda9f0a7e5aeadf76b171624
context_sha256: 6e70f111d2ef06c4783b2e2a2743832da5fe3697c81795ffd76d6b5c8c967da5
generated_at: 2026-12-14T14:45:59.683985+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/scheduled-deletion.test.ts

## Purpose
Integration tests, run against a real database, for the owner-scheduled account deletion flow: locking an account with a promised `purgeAt`, restoring it only within the grace period, and erasing it only after the grace has run out. The tests check that restore and erase never both succeed for the same account, since the claim and the conditional restore are what keep a restored account from being erased.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- Helpers:
  - `daysFromNow(days)`: returns a date offset from now (negative for the past).
  - `stored(id)`: loads the persisted user, or `null` once erased.
  - `scheduled(email, purgeAt)`: creates a user, calls `scheduleOwnDeletion`, and returns the reloaded document.
  - `restore(user)`: runs `restoreOwnAccount` inside `withTransaction`.
- `describe('scheduleOwnDeletion')`: sets `deletedAt`, `deletedBy: 'owner'`, `purgeAt` and `tokensValidAfter`. The account is then not authenticatable but is restorable.
- `describe('isRestorable')`: returns false for a banned account, an admin soft delete, and a lapsed grace.
- `describe('restoreOwnAccount')`:
  - Clears `deletedAt`, `deletedBy` and `purgeAt` inside the grace, leaving `tokensValidAfter` unchanged so old sessions stay dead.
  - Returns `false` and changes nothing once `purgeAt` has passed.
  - With two concurrent restores, exactly one wins.
- `describe('eraseScheduledDeletion')`:
  - Erases and returns `true` once the grace has run out.
  - Returns `false` and keeps the row while the grace is still running.
  - Returns `false` for an account restored after the job read it (the stale object is passed in).
  - Returns `false` for an account soft-deleted by `'reaper'`.
- `describe('findDueScheduledDeletions')`: returns only owner-scheduled rows past `purgeAt`. It excludes not-yet-due, reaper-deleted and admin-deleted rows.
- `describe('the inactivity reaper')`: `findReaperSoftDeletedPastGrace` never lists an owner-scheduled account.

## Relationships
- `src/modules/users/friends/account.ts`: provides `accountUserService`, the system under test (`scheduleOwnDeletion`, `restoreOwnAccount`, `eraseScheduledDeletion`, `findDueScheduledDeletions`, `findReaperSoftDeletedPastGrace`).
- `src/modules/users/model.ts`: `userModel` is used to read stored state and to directly update `purgeAt`.
- `src/modules/users/authenticatable.ts`: `isAuthenticatable` and `isRestorable` predicates are asserted on.
- `src/modules/users/tests/factories.ts`: `createUser` builds fixture users.
- `src/infrastructure/runtime/database.ts`: `withTransaction` supplies the session that `restoreOwnAccount` requires.
- `src/kernel/permissions.ts`: `systemCallerContext('User')` is the caller context passed to `eraseScheduledDeletion`.
- `tests/support/setup-test-db.ts`: `setupTestDb` provides the database lifecycle.

## Notes
- The "restored after the job read it" test pushes `purgeAt` into the future in the database, restores the account, then passes the stale in-memory `user` (still showing an expired grace) to `eraseScheduledDeletion`. This simulates a race with the purge job.
- The concurrent-restore test compares the sorted results with `[false, true]`.
- The `isRestorable` test mutates `banned.active` in memory only. It is not persisted.
