---
source: src/modules/users/tests/integration/authenticatable.test.ts
source_sha256: ba0e31fa4a95239cdd3a34031b87b3cb77a3b45a390034f3f59f5a5adc9a0522
context_sha256: 196a7ebfe17846e80d3dc4cb7c5318f7228319e23e3094d6e86c33eb6965ca9b
generated_at: 2026-12-14T14:43:19.211314+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/authenticatable.test.ts

## Purpose
Integration tests, run against a real database, that check the authenticatable specification gives the same answer on both paths. `AUTHENTICATABLE_FILTER` is the Mongo query form. `isAuthenticatable` is the predicate for an already-loaded account. The two must never disagree. The file also contains one test for `userRepository.linkOAuthAccount`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `STATES`: a table of four account states. These are enabled and live, banned (`active: false`), soft-deleted (`deletedAt` set), and banned plus soft-deleted. Each state carries an expected `authenticatable` boolean. Only the enabled and live state is `true`.
- Parameterized test (`it.each(STATES)`): creates a user in each state with a unique email and username. It counts matches with `userRepository.count({ _id, ...AUTHENTICATABLE_FILTER })`. It asserts that both `isAuthenticatable(user)` and `matched === 1` equal the expected value.
- Null `deletedAt` test: sets `deletedAt: null` through `updateMany`, then asserts the filter still matches the user. An explicit null is treated like a missing field.
- `googleEntry(providerId)`: helper that builds a Google provider link entry with `connectedAt: new Date()`.
- `linkOAuthAccount` test: links two Google entries (`'a'`, then `'b'`) for one user. It expects the return values `[true, false]`. It then expects `findByIdWithCredentials` to show exactly one stored `oauthAccounts` entry.

## Relationships
- `src/modules/users/authenticatable.ts`: supplies `AUTHENTICATABLE_FILTER` and `isAuthenticatable`, the code under test.
- `src/modules/users/repository.ts`: `userRepository` is used through the factories module. The tests call its `count`, `updateMany`, `linkOAuthAccount` and `findByIdWithCredentials` methods.
- `src/modules/users/tests/factories.ts`: provides `createUser` (accepts field overrides) and `userRepository`.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, imported through the `@tests/setup-test-db` alias.

## Notes
- Each test uses a distinct email and username, which the `createUser` calls rely on to avoid collisions.
- The `linkOAuthAccount` test lives in this file but is not about the authenticatable specification. Its `describe` block is separate from the specification tests.
- `STATES` evaluates `new Date()` once, when the module loads.
