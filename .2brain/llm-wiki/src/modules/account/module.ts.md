---
source: src/modules/account/module.ts
source_sha256: b1c069b65e67115d59d6040614d3a010eeca5c369eb140991a7ee80e1180fc3b
context_sha256: 5252d9fae18d853ffa905f784bd4a72351308e4bc4b80b1b5c6e17c72db80291
generated_at: 2026-12-19T11:13:52.261099+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/module.ts

## Purpose
Manifest entry for the `account` module, which handles authentication and the account lifecycle: signup, login, refresh, password reset, logout everywhere, and two-step account deletion. It wires the module's routes, config, jobs, rate limits, personal-data handling, queue consumer and domain-event subscriptions into the app. It is a separate service over the `users` record, mounted at `/account` while `/users` is a different mount.

## Key elements
- **Default export** (`satisfies AppModule`): the module manifest.
  - `name: 'account'`, mounted at `/account` with `router` from `./routes`.
  - `jobs: accountJobs`, `rateLimits: accountRateLimits`.
  - `publicConfig`: resolves the session config, OAuth providers and Terms version for `GET /config`, using `accountService` and `termsVersion()`.
  - `config`: config slices from `accountConfig`, `exportStoreConfig`, `breachedPasswordsConfig`, `sessionConfig` and `oauthConfig`.
  - `reencrypt: reencryptTotpSecrets`: re-encrypts TOTP secrets, which sit on the `users` document but are encrypted under this module's key.
  - `locales` and `templates`: directories next to the file.
- **`onRegistered(modules)`**: runs once every enabled module is known. It does three things:
  - Registers `accountAuthResolver` through `registerAuthResolver`.
  - Resolves the personal-data sections with `resolvePersonalDataSections(modules)` and stores them with `setPersonalDataSections`.
  - Collects each module's `accountView` and passes them to `setAccountViews`.
- **`personalData`**: this module's three sections.
  - `accountExports`: `collect` resolves `undefined`, and `erase` calls `eraseExports`.
  - `sessions`: `collect` calls `exportSessions`, and `erase` calls `eraseSessionsAndTokens`. Erasing also removes the one-time tokens.
  - `erasureLedger`: `collect` resolves `undefined`, and `erase` calls `recordErasure`, which writes the ledger row inside the erasure transaction.
- **`consumers`**: consumes the `WORKER_CHANNELS.ACCOUNT_EXPORT` queue as kind `heavy`. It runs `runExportJob`, validates payloads with `AccountExportJobPayloadSchema`, and sets `prefetch: 1`.
- **`subscribe()`**: registers domain-event handlers.
  - `USER_SETUP_REQUESTED`: loads the user through `accountUserService` and calls `requestAccountSetup`. If the user is gone, the request is dropped.
  - `USER_DEACTIVATED`: calls `revokeFor('deactivation', userId)`.
  - `USER_DELETION_CANCELED`: calls `handleRestoredByStaff`.
  - `ACCOUNT_ANALYTICS_CONSENT_WITHDRAWN`: calls `resolveAnalyticsProvider().forget(userId)`.

## Relationships
- `src/kernel/registry.ts`: supplies the `AppModule` type and `resolvePersonalDataSections`. Every module declares its own `personalData`, and this module resolves the combined list.
- `src/kernel/authentication.ts`: `registerAuthResolver` installs the session resolver from `./session/resolver`.
- `src/kernel/events.ts`: `onDomainEvent` is used for all subscriptions.
- `@modules/users`: provides the `USER_SETUP_REQUESTED`, `USER_DEACTIVATED` and `USER_DELETION_CANCELED` events and the `accountUserService` friend. This module shares the User document with `users`.
- `src/modules/account/events.ts`: defines `ACCOUNT_ANALYTICS_CONSENT_WITHDRAWN`.
- `src/infrastructure/observability/analytics/index.ts`: `resolveAnalyticsProvider` supplies the provider that forgets a user.
- `src/modules/account/config.ts` and `src/modules/account/oauth/config.ts`: supply the config slices.
- `src/modules/account/consent-record.ts`: supplies `termsVersion`.
- `src/modules/account/jobs.ts`: supplies `accountJobs`.
- `./rate-limits`, `./routes`, `./services/*`, `./session/*`: the implementations this manifest wires together.
- `src/modules/account/asyncapi.internal.yaml`: declares the export worker queue this module consumes.
- `src/modules/account/asyncapi.domain-events.yaml`: the module's domain-event contract.
- `shared/rules/jobs.yaml` and `shared/rules/rate-limits.yaml`: rule files that sit alongside the jobs and rate-limit definitions this module exposes.
- `src/modules/access/module.ts` and `src/modules/account-tasks/module.ts`: sibling modules the dependency graph links to this one. This file has no direct interaction with them. Any link runs through the registry or the shared User document.

## Notes
- The auth resolver is installed in `onRegistered`, not at import time. Importing the file, for example in a test or for a type, does not install it.
- The export build assembles every other module's section. This module's own `accountExports` and `erasureLedger` sections contribute no data to an export, because `collect` returns `undefined`, which omits the section. They only declare erasure behavior.
- The export path has no import-graph edge to the modules it reads from. Sections are collected through the registry, handed in via `./services/personal-data-registry`, and the worker only assembles what it is given.
- `users` and `account` both read and write the User document, so a schema change to it has to be agreed in both modules. Credentials stay on that document on purpose.
- If the analytics `forget` call rejects, the dispatch fails. The outbox then retries it and parks it as `dead`, which alerts.
- A ban ends sessions in `users`' own save. The `USER_DEACTIVATED` handler also revokes one-time links, such as password reset and email change, so they can't be spent afterwards.
