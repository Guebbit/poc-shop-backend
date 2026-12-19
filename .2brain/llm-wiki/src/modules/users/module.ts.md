---
source: src/modules/users/module.ts
source_sha256: a4fc39b6d9e1ec3bf07c2d65df2fb246fe0b3f93dfdba2b997817fbc44510e57
context_sha256: e6d3c4c260e195e9d15e63094898908a43eb4d404ad7b2f6863dc75f579da0e7
generated_at: 2026-12-19T12:22:37.618010+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/module.ts

## Purpose
Manifest entry for the `users` module. It registers the module with the kernel: routes, locales, public webhook events, personal-data export and erasure wiring, image writeback, a live-account figure, and PII re-encryption. The module covers the user record (admin-facing search, read, write and soft delete). Hard-deleting an account runs every module's `personalData.erase` hook in one transaction, which keeps other modules' dependencies on `users` one-way.

## Key elements
- **Default export** (`satisfies AppModule`) is the manifest. Its fields:
  - `name: 'users'`.
  - `mounts`: `router` and `roleRouter`, both at `/users`.
  - `locales`: the `locales` directory next to the file.
  - `config`: `[usersConfig.slice]`, which holds the PII encryption key config.
  - `reencrypt`: `reencryptUserPhones`.
  - `staffReadPurposes`: maps `ADMIN_USER_VIEWED` to the purpose string `'handling your account'`.
  - `figures.total`: counts users where `deletedAt` is null. Deactivated and unverified accounts are counted. Accounts scheduled for deletion are not, because that stamps `deletedAt`.
  - `imageTargets.users`: writeback via `userRepository.writebackImage`.
  - `personalData`: two export sections. `profile` uses `exportProfile`. `signInMethods` uses `exportSignInMethods` and lists linked providers and armed factors, with no secrets.
- **`onRegistered(modules)`** resolves all modules' `personalData` erase and minimise hooks. It stores them with `setPersonalDataErasers` and `setPersonalDataMinimisers` in `./erasure-registry`, where the hard-delete path in `src/modules/users/services/remove.ts` reads them.
- **`publicEvents`** maps `USER_ERASED` to `user.erased` (payload `{ userId }`). It maps `USER_PROFILE_CHANGED` to `user.updated` (payload `{ userId, changed }`). Payloads carry ids and field names only, never values.
- **`subscribe`** listens for `USER_ERASED` and calls `resolveAnalyticsProvider().forget(userId)`.

## Relationships
- `@kernel/registry` supplies `resolvePersonalDataErasers`, `resolvePersonalDataMinimisers`, and the `AppModule` and `PublicEventTarget` types. `webhooks` consumes `publicEvents` through `resolvePublicEvents`.
- `@kernel/events` supplies `onDomainEvent` and `DomainEventMap`.
- `@infrastructure/observability/analytics` supplies `resolveAnalyticsProvider`, used to forget an erased user.
- `account` writes through the same `userRepository`, so it has no separate image target. It also reaches this module's barrel for the record it authenticates. Its `onRegistered` follows the same pattern for `personalData` export sections.
- Roles are read through the `@modules/access` barrel. This module never writes there.
- Other modules' manifests (`src/modules/account-tasks/module.ts`, `src/modules/api-keys/module.ts`, `src/modules/cart/module.ts`) and the account and invoicing integration tests are graph neighbors. This file shows no direct interaction with them beyond the shared registry and erase hooks.

## Notes
- The analytics `forget` rejection is deliberately not swallowed. A rejection fails the dispatch, so the outbox retries it and eventually parks it as `dead`, which alerts, rather than losing it.
- `account` writes the same user document (the shared kernel), but this does not appear in the import graph.
- The re-encryption hook covers only the PII-encrypted phone. The TOTP secrets on the same document are handled by `account`'s own walk.
- The `profile` export section returns `null` when the subject's row is gone. `account`'s export assembly answers 404 for this section specifically.
