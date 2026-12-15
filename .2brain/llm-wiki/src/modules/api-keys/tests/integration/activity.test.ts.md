---
source: src/modules/api-keys/tests/integration/activity.test.ts
source_sha256: 04c57f32da0a18ccdc643e1a24502a69947f9b6445c3ca8bcafa2e3f95a7900a
context_sha256: 99c06bdc25cb75496771c72a97c09c5fde95ea690c02d67ee09210d7d1e4653e
generated_at: 2026-12-14T12:10:42.171194+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/tests/integration/activity.test.ts

## Purpose
Integration test verifying that using an API key counts as proof of life for the account that minted it. The inactivity reaper reads `lastApiKeyUseAt`, so a key-only account is not mistaken for an idle one. The test also checks the write throttles: the key's `lastUsedAt` is stamped at most once per minute, and the minter's stamp at most once per day.

## Key elements
- `setupTestDb()` and `apiKeysModule.onRegistered?.()` run at module load. The first prepares the test database. The second installs the credential resolver, as a real boot does once the module is enabled.
- `stampOf(id)` reads the user's `lastApiKeyUseAt` through `userRepository.findById`.
- `keyStampOf(id)` reads the key's `lastUsedAt` directly from `apiKeyModel`, using `.lean()`.
- `mintedKey()` creates a verified admin with `createUser` and builds a `TenantCallerContext` for the deployment tenant, with admin permissions and `scope: 'tenant'`. It then calls `mint` for a key named `ci`, with `read:WebhookSubscription` permission and a 7-day expiry. It returns `{ user, keyId, secret }`.
- Test `stamps its minter as active`:
  - The user's stamp starts out undefined.
  - After `resolveCredential(secret)`, the stamp becomes a `Date`.
  - The test waits for it with `eventually`, because the write is fire-and-forget.
- Test `writes each stamp at most once inside its throttle, and again once it has passed`:
  - It freezes time with `freezeDate()`.
  - It spies on `apiKeyRepository.touchLastUsed` and on `touchApiKeyUse` of the user repository.
  - Two resolves in a row produce one write each, `[1, 1]`.
  - After `advanceDate(61_000)`, only the key is re-stamped, `[2, 1]`.
  - After a further `DAY_MS`, both are stamped, `[3, 2]`.
- `afterEach` calls `jest.restoreAllMocks()` and `jest.useRealTimers()`.

## Relationships
- `@tests/clock` (`freezeDate`, `advanceDate`) controls time. `@tests/eventually` polls for the detached writes. `@tests/setup-test-db` provides the database lifecycle.
- `@modules/api-keys/module`, `model`, `repository`, and `services/api-keys` supply the module hook, the Mongoose model, the `touchLastUsed` spy target, and `mint`.
- `@modules/users/tests/factories` supplies `createUser` and `userRepository`, which is used to read the account's stamp and as the spy target for the minter's write.
- `@kernel/authentication` supplies `resolveCredential`, the function under test. `@kernel/permissions` supplies `permissionsOfRole`. `@kernel/access/tenant` supplies `DEPLOYMENT_TENANT_ID`.
- `@domain-primitives/time` supplies `DAY_MS`. `@types` supplies the `TenantCallerContext` type.

## Notes
- Both stamps are detached from `resolveCredential`. The throttle test uses `stampsLandedAt` to wait for both writes to land before the next step, so a late write can't leak into a later assertion.
- Throttle assertions count calls to the repository spies, and the stored timestamps are checked as well.
- In the second test `mintedKey()` runs after `freezeDate()`, so `start` is the frozen `Date.now()`.
