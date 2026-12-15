---
source: src/modules/api-keys/services/resolver.ts
source_sha256: 0c49fc6678f15aa931de2be34c344a7a0d772eb8256efe20941f62c1c14168c5
context_sha256: edc5ff2a45e3bde2c907abf0dac97451b975120659c15c1954d27dd1342520aa
generated_at: 2026-12-14T12:10:15.802739+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/services/resolver.ts

## Purpose
Implements the `CredentialResolver` that the api-keys module installs into `src/kernel/authentication.ts`. It turns a presented `sk_...` bearer token into the `Caller` it names. Permissions are re-floored against the minter's *current* permissions on every request. `module.ts` only registers the result (from `onRegistered`). The resolution logic lives here.

## Key elements
- **`fromBearerToken(token)`** (the only export): returns `Promise<Resolution<ResolvedCredential>>`. The steps are:
  1. Parse the token. A malformed token gives `{ miss: 'malformed' }`.
  2. Look the key up by public prefix with `findActiveByPrefix`.
  3. Compare the hash with `verifyApiKey`.
  4. Load the minter's current caller.
  5. Intersect the key's stored permissions with what the minter holds now.
  6. Return `{ ok: { caller, credentialId } }`.

  Every refusal resolves to a `{ miss }`. Nothing throws.
- **`currentCallerOf(apiKey)`**: loads the minter with `userService.findAuthenticatableById` and gets their roles from `accessService.rolesOf`. It builds their tenant-scoped permissions with `keysInScope`, then a `Caller` with `assembleCaller`. It also returns the user's `lastApiKeyUseAt`. It returns `undefined` if the minter is banned, soft-deleted or gone.
- **`missFor(token, prefix)`**: runs when no *active* key matches. It uses `findAnyByPrefix`. An unknown key or a wrong secret gives `invalid_signature`. A matching revoked key gives `revoked` and names the credential. A matching expired key gives `expired`.
- **`LAST_USED_THROTTLE_MS`**: 60 seconds. It limits how often a key's `lastUsedAt` is re-stamped.

## Relationships
- **`src/kernel/authentication.ts`**: supplies the `Resolution` and `ResolvedCredential` types. The `{ miss }` outcomes are what `resolveCredential` expects.
- **`src/kernel/permissions.ts`**: provides `isRuleId`, `keysInScope` and `assembleCaller`.
- **`src/kernel/ability.ts`**: provides `heldRules`, which reads the rules the CASL ability was built from.
- **`src/modules/access/index.ts`**: exposes `accessService`, whose `rolesOf(userId, tenant)` supplies the minter's roles.
- **`src/modules/users/index.ts`**: exposes `userService`, which loads the minter (`findAuthenticatableById`) and marks the minter active (`touchApiKeyUse`).
- **`src/modules/api-keys/repository.ts`**: `apiKeyRepository` provides `findActiveByPrefix`, `findAnyByPrefix` and `touchLastUsed`.
- **`src/modules/api-keys/credentials.ts`**: provides `parseApiKeyToken`, `verifyApiKey` and `displayIdOf`.
- **`src/modules/api-keys/model.ts`**: provides the `ApiKeyDocument` type.
- **`src/infrastructure/adapters/logger.ts`**: logs warnings when the fire-and-forget stamps fail.
- **`src/types/index.ts`**: provides the `Caller` type.
- **`src/modules/api-keys/module.ts`**: registers `fromBearerToken`.

## Notes
- **Permissions are never trusted from the key.** The effective set is the key's stored permissions filtered to the rule IDs the minter currently holds (`heldRules`). The baseline `keysInScope(null, 'tenant')` is then unioned in, so a key never has less than an anonymous stranger. Rules are compared literally, so an own-rows `read:Note` does not stand in for `display:Note`.
- **Staff roles count only with an authenticator armed.** `roles.tenant` is used only if `user.authenticatorEnabledAt` is set, which matches how the minter's own session behaves.
- **Suspended minters.** A banned, deleted or erased minter yields `{ miss: 'suspended', credentialId }`, before anything is stamped. Unbanning or restoring brings the keys back untouched.
- **Fire-and-forget stamps.**
  - Two writes are not awaited: `touchLastUsed` on the key (throttled in memory to once a minute) and `userService.touchApiKeyUse` on the minter (throttled daily by the service).
  - Failures are logged as warnings and never surface.
  - Requests in flight when the throttle window ends may each still write once.
- **Anti-enumeration.** A wrong secret and an unknown prefix both return `invalid_signature`. Only a presented secret that matches a retired row reveals `revoked` or `expired`. Revoked misses and suspended misses carry `credentialId`. Expired misses do not.
