---
source: src/modules/api-keys/tests/integration/api-keys.test.ts
source_sha256: bdb9f2032613724c4cc51e92131233f1f1a6664bcaf29dec47a8a39eda92b95b
context_sha256: 1bb2e79b0f65abeeb7c48a4db81e725929f3862646a001257828ed4a3b895ac4
generated_at: 2026-12-14T12:11:04.023869+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/tests/integration/api-keys.test.ts

## Purpose
Integration test suite for the API-keys module. It checks that "a credential holds a subset of the minter's permissions, never more" at two points. The first is mint time, where `src/modules/api-keys/services/api-keys.ts#isMintable` checks against the calling user. The second is every later use, where the credential resolver re-checks against what the minter holds now. It runs against a real test database, real role changes and the real `resolveCredential` path, because a mocked repository could only prove the mint-time half.

## Key elements
- **`mockOutbox` and the `jest.mock` of `@infrastructure/adapters/mailer`**: replaces `enqueueEmail` with a function that pushes `{to, template, data}` onto the outbox. The mailer is replaced rather than spied on because `jest.spyOn` can't redefine a namespace import's getter under the mutation run's swc transform. The `mock*` prefix is needed because `jest.mock` is hoisted.
- **`setupTestDb()`** and **`apiKeysModule.onRegistered?.()`**: set up the database, then register the credential resolver, as a real boot does. Without that registration `resolveCredential` answers nothing.
- **Helpers**:
  - `IN_A_WEEK`: a valid expiry timestamp.
  - `createRealUser`: persists a user through `userRepository`.
  - `makeArmedAdmin`: seeds a tenant admin membership and arms an authenticator. A staff role grants nothing until one is armed, and a key borrows the minter's staff rules only while one is.
  - `contextFor`: builds a `TenantCallerContext` with the given permissions.
- **`describe('mint — the subset boundary')`**: `mint` returns a 422 failure when:
  - the caller doesn't hold a requested permission;
  - the permission has a step-up tier (`delete:User`);
  - the permission is session-only, `credential: false` (`read:Stats`).

  `mint` succeeds when the caller holds every requested key, or holds a wildcard covering the requested one. A successful mint returns a plaintext `sk_…` secret and the permissions.
- **`describe('an own-rows rule is not a staff rule')`**:
  - Minting `display:Locale` is refused for a minter who holds only `read:Locale`.
  - A minted `display:Locale` shrinks away once its minter's role is revoked.
- **`describe('the credential-resolve path — re-floored at every use')`**:
  - Demoting the minter via `accessService.revokeRole` shrinks a key's permissions without the key document changing.
  - Deactivating the minter makes `credentialOf` return a `toBeUndefined` result. `resolveCredential` returns `{ miss: 'suspended', credentialId: <first 11 chars of the secret> }`. After reactivation the key resolves again. The stored key document is read back via `apiKeyRepository.findById`.
- The rest of the file is beyond what was shown.

## Relationships
- **`src/modules/api-keys/services/api-keys.ts`**: supplies `mint` and `revoke`, the code under test.
- **`src/modules/api-keys/module.ts`**: `onRegistered` is called to register the credential resolver.
- **`src/modules/api-keys/repository.ts`** (`apiKeyRepository`): used to inspect the stored key.
- **`src/modules/api-keys/credentials.ts`** (`mintApiKey`): imported.
- **`src/kernel/authentication.ts`**: `resolveCredential` is exercised directly.
- **`src/kernel/permissions.ts`**: `keysInScope` builds the permission sets for test callers.
- **`src/kernel/registry.ts`** (`registerModules`) and **`src/kernel/events.ts`** (`resetDomainEvents`, `emitDomainEvent`): imported. Their use is not visible in the shown portion.
- **`src/modules.ts`** (`enabledModules`) and **`src/modules/account/index.ts`** (`ACCOUNT_SESSIONS_REVOKED`): imported for the part of the file not shown.
- **`src/infrastructure/adapters/logger.ts`** (`logger`): imported. Its use is not visible in the shown portion.
- **`src/modules/access/index.ts`**: provides `accessService`, whose `revokeRole` simulates demotion.
- **`src/modules/access/tests/factories.ts`**: provides `seedMembership`.
- **`@modules/users`** and its test factories: provide `userService` and `userRepository`.
- **`@tests/*` helpers** (`setup-test-db`, `callers`, `credentials`, `authenticator`): provide the DB setup, caller contexts, `credentialOf` and `armAuthenticator`.

## Notes
- Tests narrow the `mint` result with `if (!minted.data) throw new Error('setup failed: mint was refused')`, so a refused mint in setup fails loudly instead of cascading.
- Role changes (`revokeRole`, user `active` toggles) happen between mint and use, to prove the resolver re-reads state rather than trusting the minted snapshot.
