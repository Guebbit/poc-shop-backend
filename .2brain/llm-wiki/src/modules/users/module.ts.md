---
source: src/modules/users/module.ts
source_sha256: a4fc39b6d9e1ec3bf07c2d65df2fb246fe0b3f93dfdba2b997817fbc44510e57
context_sha256: 69d274e8a30bb7bffe54cbb32ff8c0d71c3af5433623df1b6bb8ee73f36b7ac5
generated_at: 2026-12-14T14:36:16.579132+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/module.ts

## Purpose
Manifest entry for the `users` module. It declares the module's routes, locales, public webhook events, domain-event subscription, personal-data export sections, figures, re-encryption hook and config slice. The module covers the user record: admin-facing search, read, write and soft delete. Hard-deleting an account runs every module's `personalData.erase` hook in one transaction.

## Key elements
- **Default export** (`satisfies AppModule`): the manifest, named `users`.
  - `mounts`: `router` and `roleRouter` (from `./routes` and `./role-routes`), both at `/users`.
  - `locales`: the `locales` directory next to the file.
  - `imageTargets`: registers `users` with `userRepository.writebackImage` as the writeback target.
  - `staffReadPurposes`: maps `usersAuditActions.ADMIN_USER_VIEWED` to the purpose string `'handling your account'`.
  - `figures.total`: counts users with `deletedAt: null`, i.e. live accounts. Deactivated and unverified accounts are included. Accounts scheduled for deletion are not, since that stamps `deletedAt`.
  - `personalData`: export sections `profile` (via `exportProfile`) and `signInMethods` (via `exportSignInMethods`). Neither includes secrets. The `profile` section yields `null` when the subject's row is gone.
  - `reencrypt`: `reencryptUserPhones`. The phone is PII-encrypted.
  - `config`: `[usersConfig.slice]`, which covers the PII encryption key.
  - `subscribe`: on `USER_ERASED`, calls `resolveAnalyticsProvider().forget(userId)`.
- **`onRegistered(modules)`**: resolves all modules' `personalData.erase` and `minimise` hooks. It passes them to `setPersonalDataErasers` and `setPersonalDataMinimisers` in `./erasure-registry`, which the hard-delete path in `src/modules/users/services/remove.ts` uses.
- **`publicEvents`**: maps `USER_ERASED` to the webhook event `user.erased` and `USER_PROFILE_CHANGED` to `user.updated`. Payloads carry ids only. `user.updated` also carries the names of the changed fields, never their values.

## Relationships
- `@kernel/registry`: provides the `AppModule` and `PublicEventTarget` types and the `resolvePersonalDataErasers` and `resolvePersonalDataMinimisers` helpers. Webhooks pick up `publicEvents` through its `resolvePublicEvents`.
- `@kernel/events`: provides `onDomainEvent` and `DomainEventMap` for the `USER_ERASED` subscription and the public-event payload types.
- `@infrastructure/observability/analytics`: `resolveAnalyticsProvider()` supplies the provider whose `forget` is called on erasure.
- `@modules/access`: the header comment says this module reads roles through access's barrel and never writes there directly. That module is not imported in this file.
- `account`: it authenticates against this module's barrel. It also writes the same user document and goes through `userRepository` for signup, profile-update and image writeback. This is the shared kernel noted in the header, not an import in this file.
- Local imports: routes, repository, export and re-encrypt services, erasure registry, events, config and audit actions.
- The integration tests listed as neighbours (account, invoicing, stats) exercise this module through the app. This file does not import them.

## Notes
- If the `forget` call rejects, the dispatch fails. The outbox then retries it and parks it as `dead` (alerting) rather than losing it.
- The module deliberately avoids depending on other modules. They provide `personalData.erase` hooks, so their arrows to `users` stay one-way.
