---
source: src/modules/account/module.ts
source_sha256: b1c069b65e67115d59d6040614d3a010eeca5c369eb140991a7ee80e1180fc3b
context_sha256: 518d28af8aed8a71a56e42c4316db2091b4772f303c530228ad4aedc7fa7fd72
generated_at: 2026-12-14T11:32:13.274302+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/module.ts

## Purpose
Manifest entry for the `account` module. It covers authentication and the account lifecycle: signup, login, refresh, password reset, logout everywhere, and two-step account deletion. It is mounted at `/account`, separate from `/users`, and is a second service over the same User record that `users` owns. The file wires routes, jobs, config, rate limits, personal-data handlers, a queue consumer and domain-event subscriptions into the module registry.

## Key elements
- **`onRegistered(modules)`**: runs once every enabled module is known. It does three things:
  - Registers `accountAuthResolver` through `registerAuthResolver`.
  - Resolves the `personalData` sections from all modules with `resolvePersonalDataSections` and stores them with `setPersonalDataSections`.
  - Collects each module's `accountView` and passes them to `setAccountViews`.
- **Default export** (`satisfies AppModule`), with these fields:
  - `name: 'account'`.
  - `mounts`: `/account` → `router`.
  - `jobs`: `accountJobs`.
  - `publicConfig`: returns the session config, OAuth providers and `termsVersion()` for `GET /config`.
  - `rateLimits`: `accountRateLimits`.
  - `personalData`: three sections (see below).
  - `consumers`: `runExportJob` on `WORKER_CHANNELS.ACCOUNT_EXPORT`, with kind `heavy`, payload schema `AccountExportJobPayloadSchema` and `prefetch: 1`.
  - `config`: slices from `accountConfig`, `exportStoreConfig`, `breachedPasswordsConfig`, `sessionConfig` and `oauthConfig`.
  - `reencrypt`: `reencryptTotpSecrets`.
  - `onRegistered`.
  - `subscribe`.
  - `locales` and `templates`: directories next to the file.
- **`personalData` sections**:
  - `accountExports`: `collect` resolves `undefined`, because an export copies what the other sections already say. `erase` calls `eraseExports`.
  - `sessions`: `collect` calls `exportSessions` (metadata only). `erase` calls `eraseSessionsAndTokens`, which also removes one-time tokens.
  - `erasureLedger`: `collect` resolves `undefined`. `erase` calls `recordErasure`, which writes the ledger row inside the erasure transaction.
- **`subscribe()`** registers four domain-event handlers:
  - `USER_SETUP_REQUESTED`: loads the user through `accountUserService.getById` and calls `requestAccountSetup`. A user deleted before the event fires is dropped.
  - `USER_DEACTIVATED`: calls `revokeFor('deactivation', userId)`, so one-time links stop being spendable after a ban.
  - `USER_DELETION_CANCELED`: calls `handleRestoredByStaff`.
  - `ACCOUNT_ANALYTICS_CONSENT_WITHDRAWN`: calls `resolveAnalyticsProvider().forget(userId)`. A rejection fails the dispatch, so the outbox retries it and parks it `dead` with an alert.

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` type and `resolvePersonalDataSections`.
- **`src/kernel/authentication.ts`**: `registerAuthResolver` installs this module's resolver for the app's guards.
- **`src/kernel/events.ts`**: `onDomainEvent` backs the subscriptions.
- **`@modules/users`**: provides the `USER_*` event constants and `accountUserService` (via `friends/account`). The two modules share the User document.
- **`src/infrastructure/observability/analytics/index.ts`**: `resolveAnalyticsProvider` is used on consent withdrawal.
- **`src/modules/account/events.ts`**: defines `ACCOUNT_ANALYTICS_CONSENT_WITHDRAWN`.
- **`src/modules/account/config.ts`, `./session/config`, `src/modules/account/oauth/config.ts`**: supply the config slices.
- **`src/modules/account/consent-record.ts`**: supplies `termsVersion`.
- **`src/modules/account/rate-limits.ts`**: supplies `accountRateLimits`.
- **`src/modules/account/jobs.ts`**: supplies `accountJobs`.
- **`src/modules/account/asyncapi.internal.yaml`**: declares the export queue consumed here.
- **`./services/*`, `./session/*` and `./routes`**: provide the handlers, erasure functions, export job, resolver and router that this file wires together.
- **`shared/rules/jobs.yaml`, `shared/rules/rate-limits.yaml`, `src/modules/account/module.yaml`**: related declarations in the graph. This file does not import them.
- **`src/modules/access/module.ts`**: appears as a graph neighbor. This file has no visible direct interaction with it.

## Notes
- The auth resolver is installed in `onRegistered`, not at import time. Importing the file (for a type or in a test) does not install it.
- `POST /account/export` reaches other modules without any import. Each module declares its own `personalData`, and this module resolves the list in `onRegistered` and hands it to the export worker through `src/modules/account/services/personal-data-registry.ts`.
- The User document is shared with `users`, and credentials stay on it on purpose. A schema change there has to be agreed in both modules.
- TOTP secrets live on the `users` document but are encrypted under this module's key, which is why `reencrypt` is declared here.
- This module owns the `accountexports`, `sessions`, `verificationtokens` and `erasureledgers` collections.
