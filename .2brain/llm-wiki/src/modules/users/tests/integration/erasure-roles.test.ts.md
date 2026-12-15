---
source: src/modules/users/tests/integration/erasure-roles.test.ts
source_sha256: 8de07ba4650b7b02f32b37a9fdb1f2850246c37fcfceb0e0ac2ba64dd3bd6079
context_sha256: 4a6d7358f0d6e4d5a63918fb12fddb7a3a0c68867d9e5875a1170f79b612f3a8
generated_at: 2026-12-14T14:43:57.124875+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/erasure-roles.test.ts

## Purpose
Integration test verifying that hard-deleting a user account removes the account's roles in the same transaction, via the `access` module's own erase hook. It drives the behavior over HTTP so the real module list builds the erase hooks, as a deployment would.

## Key elements
- `setupTestDb()` — called at module level to prepare the test database.
- `bootErasers` — snapshot of `personalDataErasers()` taken at load, representing the hooks registered at boot.
- `afterEach` — restores the boot hooks with `setPersonalDataErasers(bootErasers)` after each case.
- `failingEraser` — a `PersonalDataEraser` that rejects with `'a later hook failed'`, simulating a later module's hook failing after `access`'s has run.
- Test "removes the role it holds, with the account" — an admin sends `DELETE /users/:id?hardDelete=true` for a user created with the `support` role. It expects a 204, empty `accessService.membershipsOf(target.id)`, and the account no longer found by `userRepository.findById`.
- Test "keeps its roles when a later step of the erasure fails and the account stays" — appends `failingEraser` to the boot hooks, then repeats the delete. It expects a status of 500 or higher, the user still present, and exactly one membership remaining.

## Relationships
- `src/modules/users/erasure-registry.ts` — supplies `personalDataErasers` and `setPersonalDataErasers`, used to snapshot, swap and restore the hooks.
- `src/kernel/registry.ts` — provides the `PersonalDataEraser` type.
- `src/modules/access/index.ts` — exports `accessService`, used to check remaining memberships.
- `src/modules/users/tests/factories.ts` — supplies `createUser` (with a role argument) and `userRepository` for setup and assertions.
- `tests/support/http.ts` (`@tests/http`) — supplies `api` and `authenticateAs` for the HTTP calls and admin bearer token.
- `tests/support/setup-test-db.ts` — supplies `setupTestDb`.

## Notes
- The second test asserts atomicity: the failing hook runs after `access`'s hook, yet the roles and the account must both survive, so the role removal has to roll back with the transaction.
- Because the test swaps the global eraser list, the `afterEach` restore is required to avoid leaking `failingEraser` into other tests.
