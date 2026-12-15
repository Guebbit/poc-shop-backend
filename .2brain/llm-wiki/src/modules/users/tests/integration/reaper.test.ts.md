---
source: src/modules/users/tests/integration/reaper.test.ts
source_sha256: 4aededb08d156bf4fb23b2bc5ecdce75c370462caa3f89c7cc4383f62b5cd022
context_sha256: 6dd46e3ffabdb3e806518456abf2e34f587c4f57ba9cb297f7e0990667192330
generated_at: 2026-12-14T14:45:30.038405+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/reaper.test.ts

## Purpose
Integration tests for which accounts the inactivity reaper may take offline. The reaper only touches customers (plus unverified accounts and accounts with no role). Anyone at staff or admin level, including a tenant's sole administrator, must never be listed in any of the three stages (warn, soft-delete, hard-delete), however inactive they are. The tests also cover the reaper's soft and hard delete behaviour.

## Key elements
- `makeInactive(id, extra)`: backdates `createdAt` to `LONG_AGO` through `userModel.updateOne` with `timestamps: false` and `overwriteImmutable: true`, because `createdAt` is immutable. It also applies extra fields such as `inactivityWarnedAt`, `lastActiveAt`, `deletedBy` and `active`.
- `inactiveAccount(name, role?, platformRole?)`: creates a user with `createUser`, optionally seeds a platform-level membership with `seedMembership`, then backdates it.
- `warnedUser(overrides, role?)`: creates a user, sets `inactivityWarnedAt`, and returns the stored document.
- `daysAgo`, `emailsOf`, `markerOf`: helpers for building dates, sorting the emails a stage lists, and reading the raw `deletedBy` marker.
- `LONG_AGO` and `NOW`: the date constants the stage cutoffs are compared against.
- Describe blocks:
  - **Candidates**: tests for `findInactiveUnwarned`, `findWarnedStillInactive` and `findReaperSoftDeletedPastGrace`. They cover role filtering, `lastActiveAt` counting as activity, and the grace period being measured from the warning. They also cover re-warning an account that returned and went idle again, skipping disabled accounts (`active: false`), and excluding non-reaper soft deletes from hard deletion.
  - **Who soft-deleted the account**: `softDeleteInactive` sets `deletedBy = 'reaper'`, a staff deletion does not, and restoring the account clears the marker.
  - **Soft delete refusals**: `softDeleteInactive` throws (message contains "warned") for an unwarned account, and returns `false` for an account with a staff role.
  - **Hard delete**: `eraseInactive` returns `true` and removes the row for a reaper soft delete. It throws (message contains "soft-deleted") and leaves the row for a soft delete made by someone else.
  - **API-key use counts as activity**: `lastApiKeyUseAt` keeps an account out of the warning stage.

## Relationships
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to set up the test database.
- `src/modules/users/model.ts`: `userModel` is used for direct backdating, reads and lean lookups.
- `src/modules/users/friends/account.ts`: `accountUserService` is the system under test, supplying the `find*` stage queries, `softDeleteInactive` and `eraseInactive`.
- `src/modules/users/services/index.ts`: `userService` is used to simulate staff deletion and restoration of accounts (via `removeById` and `restoreById`).
- `src/modules/users/tests/factories.ts`: `createUser` builds the accounts.
- `src/modules/access/tests/factories.ts`: `seedMembership` creates platform-only operator memberships.
- `src/kernel/permissions.ts`: `systemCallerContext('User')` is the caller identity for the reaper's operations.
- `tests/support/callers.ts`: `callerContextAs('admin')` gives an admin caller for staff-side removal and restore.

## Notes
- The "no account is inactive" test's title says "queries nothing more", but the visible assertion only checks for an empty result.
- Operator-only (platform role) accounts and accounts with a customer role plus an operator membership are both excluded from warning candidates.
- Only the first part of the file was available when this page was written, so later tests in the "API-key use counts as activity" block are not covered.
