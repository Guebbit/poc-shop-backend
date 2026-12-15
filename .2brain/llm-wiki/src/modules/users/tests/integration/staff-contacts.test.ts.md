---
source: src/modules/users/tests/integration/staff-contacts.test.ts
source_sha256: 530d213130844eccc22b01fe9005a63e5a10ad87afbbb0c909f6c6d0c7f6d684
context_sha256: 345d9ebc46d5794c4ae7d487ffcaa40928524a332663e4c2ec518038df0b8967
generated_at: 2026-12-14T14:47:01.424559+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/staff-contacts.test.ts

## Purpose
Integration tests for `userService.staffContacts`, which takes a list of user IDs a staff notice is meant for and returns only those who can actually act on it. A staff role is withheld without an armed authenticator, and banned or deleted accounts can't sign in, so those users are excluded.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `describe('staffContacts')` with three cases:
  - **Armed, live account**: returns `{ id, email, locale }` for a user with `authenticatorEnabledAt` set (checked with `toEqual` on the exact shape, using locale `'it'`).
  - **Exclusions**: given four users (armed, no authenticator, banned via `active: false`, deleted via `deletedAt`), only the armed one's id is returned.
  - **Empty input**: `staffContacts([])` resolves to `[]`. The test title says the database is not queried, but the test only asserts the empty result.

## Relationships
- `@modules/users/services` (`src/modules/users/services/index.ts`): provides `userService`, whose `staffContacts` method is the code under test.
- `@modules/users/tests/factories` (`src/modules/users/tests/factories.ts`): provides `createUser`, used to insert users with specific `email`, `username`, `locale`, `authenticatorEnabledAt`, `active` and `deletedAt` values.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`, which sets up the database these tests run against.

## Notes
- The three conditions that exclude an account are: no `authenticatorEnabledAt`, `active: false`, and a set `deletedAt`. Each excluded user in the second test is excluded for one reason only, because the other fields are set to qualify.
- The tests don't assert result ordering. The exclusion test compares a list that contains only one id.
