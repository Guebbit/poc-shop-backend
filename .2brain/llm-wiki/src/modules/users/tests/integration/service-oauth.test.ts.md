---
source: src/modules/users/tests/integration/service-oauth.test.ts
source_sha256: 3683ce90eff069693d77deb672d599950c4807b3cf101db6ff463c1a866315bc
context_sha256: 34b280af39efe2638d8bbe4a0f41f0ec1a3207efc7e1d42406f0120e5d12bfe1
generated_at: 2026-12-14T14:46:20.307125+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/service-oauth.test.ts

## Purpose
Integration tests for `accountUserService.findByOAuthIdentity`, the first lookup that `src/modules/account/services/oauth.ts` runs on every OAuth callback. The tests check that the lookup applies the same filtering as `findForLogin`. An account that was deactivated or soft-deleted after linking a provider must not resolve, so it cannot obtain a session through OAuth.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `linkIdentity(userId)`: helper that calls `userRepository.linkOAuthAccount` with a fixed identity (`provider: 'google'`, `providerId: 'subject-1'`, `connectedAt: new Date()`). This is the same shape a real callback writes.
- Test cases in `describe('accountUserService.findByOAuthIdentity')`:
  - Finds an active account by provider + providerId.
  - Resolves falsy for a deactivated account (`active: false`) that has the identity linked.
  - Resolves falsy for a soft-deleted account (`deletedAt` set) that has the identity linked.
  - Resolves falsy for an identity nobody holds.

## Relationships
- `../../friends/account` (`src/modules/users/friends/account.ts`): provides `accountUserService`, the unit under test.
- `@modules/users/tests/factories`: provides `createUser` for building users and `userRepository`, used to link OAuth accounts.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`, which sets up DB state for the suite.
- `src/modules/users/repository.ts`: not imported directly. It is reached through the `userRepository` exported by the factories, and `linkOAuthAccount` comes from there.

## Notes
- The negative cases link the identity first and only then expect no match. This shows that exclusion comes from the account's state, not from a missing link.
- The tests check falsy results (`toBeFalsy`), so `null` and `undefined` both pass.
