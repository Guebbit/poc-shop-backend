---
source: tests/integration/concurrency/account-deletion-races.test.ts
source_sha256: 6586fdf6748cd8e85cdaf5a396a7b7e383b3c23377b921ed1ee61bd84f54f687
context_sha256: 9132247c7137e1b43bb685fadab8ed16d80e62360060c8a93b319ce0ec89fa5f
generated_at: 2026-12-14T15:34:34.518751+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/concurrency/account-deletion-races.test.ts

## Purpose
Integration test for a race on a scheduled self-deletion at the edge of its grace period. The purge claims a row with `purgeAt <= now` as the first write of its erase transaction, while a restore matches only `purgeAt > now`. With a single clock they can never both match. The test simulates two app nodes with disagreeing clocks, where the restore's node still sees the grace running and the purge's node sees it over. It asserts the row goes to exactly one of them: erased and not restored, or restored and not erased, with no errors.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `beforeEach`: registers `accountModule` and `usersModule` via `registerModules`.
- `afterEach`: calls `resetDomainEvents()`.
- `onTheEdge(index)`: creates a user (email `edge-<index>@example.com`) with `deletedAt` one day ago, `deletedBy: 'owner'`, and `purgeAt` one second in the past. It returns `{ user, purgeAt }`.
- Test `gives each account to exactly one of them`: creates `RACE_SIZE` edge accounts, then for each one runs two operations concurrently under `Promise.allSettled`:
  - `accountUserService.eraseScheduledDeletion(user, systemCallerContext('User'), new Date())`
  - `accountUserService.restoreOwnAccount(user, new Date(purgeAt - 1ms), session)`, inside `withTransaction`. This is the "clock a second behind" node.
- Assertions per account:
  - Both promises are `fulfilled`.
  - Exactly one of the two results is truthy (`erasedOk !== restoredOk`).
  - `userRepository.findById` returns `null` exactly when the erase won.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides the DB lifecycle via `setupTestDb`.
- `@tests/race` (`tests/support/race.ts`): supplies `RACE_SIZE`, the number of concurrent rounds.
- `@kernel/registry`: `registerModules` loads `accountModule` (`src/modules/account/module.ts`) and `usersModule` (`src/modules/users/module.ts`).
- `@kernel/events`: `resetDomainEvents` clears event state between tests.
- `@kernel/permissions`: `systemCallerContext('User')` supplies the caller context for the erase.
- `@modules/users/friends/account`: `accountUserService` is the code under test (`eraseScheduledDeletion`, `restoreOwnAccount`).
- `@modules/users/tests/factories`: `createUser` and `userRepository` seed accounts and read back the final state. The repository itself lives in `src/modules/users/repository.ts`.
- `@infrastructure/runtime/database`: `withTransaction` supplies the session for the restore call.

## Notes
- The clock skew is simulated by passing different `now` values. The erase gets `new Date()`, and the restore gets `purgeAt - 1ms`, so the restore sees the grace as still running.
- Success is defined as no rejections plus mutual exclusion. A losing operation must resolve with a falsy result, not throw.
