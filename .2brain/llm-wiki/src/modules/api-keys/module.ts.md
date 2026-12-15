---
source: src/modules/api-keys/module.ts
source_sha256: 943893df26ac102f8d691b4a6bfc1ec6300402740c6d757365d81fa3e690947f
context_sha256: bf376185caa112c30fb7e2663db2fb4de5906a0675e7c50b1e6d601cc9c236a4
generated_at: 2026-12-15T06:11:48.471004+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/module.ts

## Purpose
Manifest entry for the `api-keys` module, which handles machine-to-machine credentials: minting, listing and revoking keys, plus a `CredentialResolver` that lets an `sk_...` bearer token authenticate a request the way a JWT does. The module owns the `apikeys` collection outright, and no other module reads or writes it.

## Key elements
- **`credentialResolver`**: a single module-lifetime object `{ fromBearerToken }`. It is created once because registering a fresh object each time would trip the kernel's two-sign-in-modules throw. Registering the same object again is a no-op.
- **`onRegistered`**: calls `registerCredentialResolver(credentialResolver)`. This runs only once the module is known to be enabled. Registering at import time would let any file that merely imports this one (a type, a test) enable `sk_...` authentication app-wide.
- **Default export** (`satisfies AppModule`):
  - `name: 'api-keys'`
  - `mounts`: the `router` from `./routes` at `/api-keys`
  - `onRegistered`
  - `subscribe`
  - `locales`: the `locales` directory next to this file
  - `templates`: the `templates` directory next to this file
  - `personalData`
- **`subscribe`**: registers two domain-event listeners, both of which call `revokeAllMintedBy(userId, reason)`:
  - `ACCOUNT_SESSIONS_REVOKED` passes the event's `reason`. A key outlives every session, so events that end sessions wholesale also revoke what the person minted.
  - `ACCOUNT_AUTHENTICATOR_REMOVED` passes the fixed reason `'authenticator-removed'`. This covers a staff member losing their authenticator app.
- **`personalData`**: a single section, `apiKeys`.
  - `collect` returns `findOwnApiKeys(subject.userId)`.
  - `erase` calls `apiKeysDeleteByUserId(userId, session)` inside the account-erasure transaction, so an erased user's key rows don't outlive the account.

## Relationships
- **`@kernel/authentication`**: supplies `registerCredentialResolver`. This module fills that kernel port from `onRegistered`.
- **`@kernel/registry`**: supplies the `AppModule` type that the manifest must satisfy.
- **`@kernel/events`**: supplies `onDomainEvent`, used to subscribe to account events.
- **`@modules/account`** (`src/modules/account/index.ts`): supplies the `ACCOUNT_SESSIONS_REVOKED` and `ACCOUNT_AUTHENTICATOR_REMOVED` event constants. `account` only announces these events and knows nothing about keys.
- **`./routes`**: provides the `router` mounted at `/api-keys`.
- **`./services/resolver`**: provides `fromBearerToken`.
- **`./services/api-keys`**: provides `findOwnApiKeys`, `apiKeysDeleteByUserId` and `revokeAllMintedBy`.
- **Integration tests** in `tests/integration/` exercise this wiring: activity, api-keys, global-limit-refund, revoked-by-account, revoked-by-authenticator-removal and sessions-revoked-outbox.

## Notes
- Don't move `registerCredentialResolver` to import time or build a new resolver object per call. The first enables auth for the whole app without the module being enabled, and the second triggers the kernel's throw.
- The file's header points to `docs/modules/api-keys.md#its-neighbourhood` for the module's wider context.
