---
source: src/modules/account/analytics.ts
source_sha256: be748395964a00ac204d22cde7211e506fdbf6fd14196d79189a1a69134a32aa
context_sha256: 69a3f2e31c621c64301f909b9fdca3cc983fae1e5ed8074a23ff29c41e322cf2
generated_at: 2026-12-15T06:07:50.787251+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/analytics.ts

## Purpose
Declares the analytics event names the account module emits (signup, login, logout, profile view, account deletion and restore). It also registers them with the analytics port's type map. That way the event catalogue grows with the modules that own the names, the same way `./audit.ts` does for audit actions. Signup and login anchor the funnel that other rates are measured against.

## Key elements
- `accountAnalyticsEvents`: a `const` object mapping keys to snake_case event-name strings:
  - `USER_SIGNED_UP` → `user_signed_up`
  - `USER_LOGGED_IN` → `user_logged_in`
  - `USER_LOGGED_OUT` → `user_logged_out`
  - `USER_PROFILE_VIEWED` → `user_profile_viewed`
  - `ACCOUNT_DELETION_SCHEDULED` → `account_deletion_scheduled`
  - `ACCOUNT_RESTORED` → `account_restored`
- `declare module '@infrastructure/observability/analytics'`: augments `AnalyticsEventMap` with an `account` entry. Its type is the union of all values in `accountAnalyticsEvents`.

## Relationships
The service neighbors (`signup`, `logout`, `oauth`, `profile`, `account-deletion`) and `src/modules/account/session/login-observability.ts` sit in the account module that owns these names. The file itself doesn't import them or show how they use it. The augmented type is `@infrastructure/observability/analytics`, and `tests/unit/infrastructure/observability/analytics.test.ts` relates to it. The integration tests (`oauth-link`, `self-service`, `service`) are also graph neighbors. The file content doesn't show what they assert.

## Notes
- Each event name has exactly one emitter. These names stay server-side. The frontend sends only its own browser events, which are documented in the frontend's own docs, and never these names.
- `USER_LOGGED_OUT` is emitted server-side because both logout routes are real requests the API answers. Log-out-everywhere reports only a success. A single logout always reports, even when there is no cookie to revoke.
- The account purge deliberately fires no event, since no request or consent is behind it.
- Naming conventions are documented in `docs/understand/analytics.md#naming`.
