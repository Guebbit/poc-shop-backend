---
source: src/modules/api-keys/module.ts
generated_at: 2026-12-14T12:08:25.348913+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/module.ts

## Purpose
Manifest entry for the `api-keys` module, which provides machine-to-machine credentials: minting, listing and revoking keys, plus a `CredentialResolver` that lets an `sk_...` bearer token authenticate a request the way a JWT does. The module owns the `apikeys` collection outright, and no other module reads or writes it.

## Key elements
- **`credentialResolver`**: a single module-lifetime object wrapping `fromBearerToken`. It is created once because registering a fresh object each time would trip the kernel's two-sign-in-modules throw. Registering the same object again is a no-op.
- **`onRegistered`**: calls `registerCredentialResolver(credentialResolver)`. It runs only once the module is known to be enabled.
- **Default export (`satisfies AppModule`)**: the manifest.
  - `name: 'api-keys'`.
  - `mounts`: the `router` from `./routes` at `/api-keys`.
  - `onRegistered`.
  - `subscribe`: registers two domain-event handlers (see Relationships).
  - `locales` and `templates`: the `locales` and `templates` directories next to the file.
  - `personalData`: one entry with section `apiKeys`.
    - `collect` returns `findOwnApiKeys(subject.userId)`.
    - `erase` calls `apiKeysDeleteByUserId(userId, session)` inside the erasure transaction.

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` type that the manifest must satisfy.
- **`src/kernel/authentication.ts`**: supplies `registerCredentialResolver`. This is the "module fills a kernel port" pattern, which the file's header comment says `account/module.ts` also uses.
- **`src/kernel/events.ts`**: supplies `onDomainEvent`, used in `subscribe`.
- **`src/modules/account/index.ts`**: supplies the `ACCOUNT_SESSIONS_REVOKED` and `ACCOUNT_AUTHENTICATOR_REMOVED` event constants.
  - On `ACCOUNT_SESSIONS_REVOKED`, the module calls `revokeAllMintedBy(userId, reason)`.
  - On `ACCOUNT_AUTHENTICATOR_REMOVED`, it calls `revokeAllMintedBy(userId, 'authenticator-removed')`.
  - `account` only announces these events and knows nothing about keys.
- **`./routes`**: provides the `router` that is mounted.
- **`./services/resolver`**: provides `fromBearerToken`.
- **`./services/api-keys`**: provides `findOwnApiKeys`, `apiKeysDeleteByUserId` and `revokeAllMintedBy`.
- **`module.yaml`**: sits alongside this file as module metadata.
- **Integration tests** in `tests/integration/` cover this behavior: activity, the API keys themselves, global-limit refund, revocation by account, revocation by authenticator removal, and the sessions-revoked outbox.

## Notes
- The resolver is registered in `onRegistered`, not at import time. Otherwise anything that merely imports the file, such as a type or a test, would enable `sk_...` authentication for the whole app.
- Keys outlive sessions, so events that end sessions wholesale also revoke the keys the person minted. The file's comments say the list of revocation causes is owned by `account/domain/revocation.ts`.
- Erasure deletes keys in the same transaction as the account. Without this hook, an erased user's key rows would remain, even though the resolver already refuses keys whose user is gone.
