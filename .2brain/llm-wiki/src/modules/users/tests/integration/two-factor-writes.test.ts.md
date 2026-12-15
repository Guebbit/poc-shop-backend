---
source: src/modules/users/tests/integration/two-factor-writes.test.ts
source_sha256: 6634345f9f92801d6095b90a5d2be744f9f937c55f5244319a3d3ba20117ecd3
context_sha256: d46b6224af4eab109e5f9b6d869f0f18bf653e68f00a9d6d77daee1b3711aba6
generated_at: 2026-12-14T14:47:10.373034+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/two-factor-writes.test.ts

## Purpose
Integration tests for the account service's two-factor write paths. They check that `persistTwoFactorMethods` writes only what the caller changed, per method, in one atomic update, rather than the whole array as it was loaded. Each case loads two copies of the same account and lets them write in turn, which simulates two requests in flight. The file also covers `spendBackupCode` and the derived armed flag (`twoFactorEnabledAt`), but the visible part of the file ends partway through that section.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `ARMED`: fixture with a `totp` entry (`secret`, `lastUsedStep`) and an `email` entry (`codeHash`, `codeSentAt`, `codeExpiresAt`, `codeAttempts`).
- `load(id)`: returns a fresh copy of the user via `accountUserService.findByIdWithCredentials`, and throws if the user is missing.
- `field(id, method, key)`: reloads the account and returns one field of one method's entry.
- `entryOf(user, method)`: returns a method's entry on a loaded copy, and throws if the fixture lacks it.
- `withCodes()`, `codesOf(id)`: create an armed user with three backup-code digests and a salt, and read the stored digests back.
- `flagOf(id)`: reads `twoFactorEnabledAt` fresh.
- `describe('persistTwoFactorMethods')` cases:
  - A TOTP `lastUsedStep` claimed by another request is not overwritten by a stale copy. `claimTotpStep` supplies the claims.
  - Requests touching different methods both land, with no lost-race error.
  - Unsetting a field clears only that field.
  - A method added after load is written beside the existing ones.
  - A second argument of `['totp']` drops only the named method and keeps a concurrent change to the other. `'all'` drops every method.
  - Account-level fields are written in the same update: `twoFactorBackupCodes`, and `tokensValidAfter` via `markSessionsEnded`.
  - When two requests start the same enrollment, one entry per method remains and the last write wins.
  - A copy with no change sends nothing.
  - A real change leaves the document's version (`versionOf`) and `updatedAt` untouched.
  - Persisting settles the copy, so a second persist does not resend values another request has since changed.
- `describe('spendBackupCode')` cases:
  - Only one of two copies holding the same code can spend it.
  - A code spent by another copy does not come back when a stale copy persists.
  - Spending settles the copy, so its next persist does not resend the list.

## Relationships
- `src/modules/users/friends/account.ts`: provides `accountUserService`, which is the code under test: `findByIdWithCredentials`, `claimTotpStep`, `persistTwoFactorMethods`, `spendBackupCode` and `markSessionsEnded`.
- `src/modules/users/model.ts`: supplies the `TwoFactorMethodRecord` and `UserDocument` types.
- `src/modules/users/tests/factories.ts`: supplies `createUser` for seeding accounts. It also exports `userRepository`, which the visible part of the file imports but does not use.
- `src/infrastructure/persistence/versioning.ts`: supplies `versionOf`, used to assert that persisting leaves the document version unchanged.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`, which sets up the database for the tests.
- `src/modules/users/repository.ts`: a graph neighbor, but the visible part of the file does not use it directly.

## Notes
- The tests rely on holding several loaded copies of one account at once, so they are written around stale-copy behavior rather than single-request flows.
- `Types` from mongoose is imported, but the visible part of the file does not use it.
