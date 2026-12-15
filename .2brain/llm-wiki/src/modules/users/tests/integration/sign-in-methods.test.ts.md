---
source: src/modules/users/tests/integration/sign-in-methods.test.ts
source_sha256: 63117723d32f599317640bba4e13c1857ebce6303fea6376e47d03e8c5a51ccf
context_sha256: 093363df0fdf4df759a7d872ccb4a93648fbf0babe52b484f687181357d3c04b
generated_at: 2026-12-14T14:46:56.218101+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/sign-in-methods.test.ts

## Purpose
Integration tests for `exportSignInMethods`, the service that builds the `signInMethods` section of a user data export. The section reports which OAuth providers are linked and which second factors are armed. The tests also check that it never exposes anything that could open those factors, such as secrets, codes in flight, or backup-code digests.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `LINKED_AT` / `ARMED_AT`: fixed `Date` constants, so the ISO strings in the output can be compared exactly.
- `describe('exportSignInMethods')` with four cases:
  - **Full account**: a user with a `totp` factor (secret, `lastUsedStep`) and an `email` factor (`codeHash`, `codeExpiresAt`, `codeAttempts`), plus backup codes and a salt, plus a linked Google account. The result must equal exactly `{ providers: [{ provider, providerId, connectedAt }], twoFactor: [{ method, enrolledAt }, ...] }`, with dates as ISO strings and none of the sensitive fields.
  - **Unconfirmed factor**: a `totp` method with no `enrolledAt` is omitted, because it guards no login. Both lists come back empty.
  - **Password-only account**: returns `{ providers: [], twoFactor: [] }`.
  - **Unknown user id**: asserted with `toBeUndefined`, so the export assembly omits the section.

## Relationships
- `src/modules/users/services/sign-in-methods.ts`: provides `exportSignInMethods`, the function under test.
- `src/modules/users/tests/factories.ts`: provides `createUser`, which seeds users with `twoFactorMethods`, `twoFactorBackupCodes` and `twoFactorBackupCodeSalt`. It also provides `userRepository`, which the test uses to link a Google OAuth account to the user.
- `src/modules/users/repository.ts`: related through the dependency graph. The test reaches the repository only via the `userRepository` export from the factories file.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, imported via the `@tests/setup-test-db` alias.

## Notes
- The first test uses `toEqual` against the whole section, so any new field on the output, including a leaked secret, fails the test.
- A factor counts as armed only when it has `enrolledAt`. This is inferred from the test fixtures, since the service code is not shown here.
