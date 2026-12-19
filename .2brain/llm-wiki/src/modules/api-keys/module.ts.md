---
source: src/modules/api-keys/module.ts
source_sha256: 943893df26ac102f8d691b4a6bfc1ec6300402740c6d757365d81fa3e690947f
context_sha256: 9182928571fcc0df64230ca03dd6f5f6ea4a85ed976a2a1310cc70cc45dd783d
generated_at: 2026-12-19T11:20:20.630842+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/module.ts

## Purpose
Manifest entry for the `api-keys` module, which handles machine-to-machine credentials: minting, listing, and revoking keys, plus a `CredentialResolver` that lets an `sk_...` bearer token authenticate a request like a JWT. The module owns the `apikeys` collection outright, so no other module reads or writes it.

## Key elements
- **`credentialResolver`**: a module-level object `{ fromBearerToken }`. It is created once so that registering it again is a no-op. A fresh object each time would trip the kernel's two-sign-in-modules throw.
- **`onRegistered`**: calls `registerCredentialResolver(credentialResolver)`. It runs only once the module is known to be enabled.
- **Default export** (`satisfies AppModule`):
  - `name: 'api-keys'`.
  - `mounts`: the `router` from `./routes`, at `/api-keys`.
  - `onRegistered`: see above.
  - `subscribe`: registers two domain-event handlers (below).
  - `locales` and `templates`: the `locales` and `templates` directories next to the file.
  - `personalData`: one `apiKeys` section. `collect` returns `findOwnApiKeys(subject.userId)`. `erase` runs `apiKeysDeleteByUserId(userId, session)` inside the erasure transaction.
- **Event handlers** (in `subscribe`):
  - `ACCOUNT_SESSIONS_REVOKED` calls `revokeAllMintedBy(userId, reason)`.
  - `ACCOUNT_AUTHENTICATOR_REMOVED` calls `revokeAllMintedBy(userId, 'authenticator-removed')`.

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` type that the manifest must satisfy.
- **`src/kernel/authentication.ts`**: supplies `registerCredentialResolver`. The module fills this kernel port from its own `onRegistered` hook. The file says this is the same shape as the `registerAuthResolver` already established in `src/modules/account/module.ts`.
- **`src/kernel/events.ts`**: supplies `onDomainEvent`, used to subscribe to account events.
- **`src/modules/account/index.ts`**: supplies the event constants `ACCOUNT_SESSIONS_REVOKED` and `ACCOUNT_AUTHENTICATOR_REMOVED`. `account` only announces these events and knows nothing about keys.
- **`src/modules/api-keys/routes.ts`**: supplies the `router` that is mounted.
- **`src/modules/api-keys/services/resolver.ts`**: supplies `fromBearerToken`.
- **`src/modules/api-keys/services/api-keys.ts`**: supplies `findOwnApiKeys`, `apiKeysDeleteByUserId`, and `revokeAllMintedBy`.
- **Integration tests** in `src/modules/api-keys/tests/integration/` cover activity, the main API, global-limit refund, revocation by account events, revocation on authenticator removal, and the sessions-revoked outbox.

## Notes
- Registration happens in `onRegistered`, not at import time. Otherwise anything that merely imports the file, such as a type or a test, could enable `sk_...` authentication for the whole app.
- Keys outlive sessions, so events that end sessions wholesale also revoke the keys that person minted. The file's comments say the list of revocation causes is owned by the account module's revocation domain code.
- Account erasure deletes the user's keys in the same transaction. The comments explain that, without this, the resolver would refuse keys of a deleted user, but the rows would stay behind.
