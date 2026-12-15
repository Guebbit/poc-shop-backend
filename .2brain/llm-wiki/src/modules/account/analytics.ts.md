---
source: src/modules/account/analytics.ts
generated_at: 2026-12-14T11:25:56.538838+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/analytics.ts

## Purpose
Declares the analytics event names that the account module emits. These are signup and login, which anchor the funnel that other rates are measured against, plus logout, profile view and account deletion/restore. The file also registers the names with the analytics port's type map, so the event catalogue grows with the modules that own the names. It follows the same pattern as `./audit.ts` does for audit actions.

## Key elements
- `accountAnalyticsEvents`: a `const` object mapping keys to snake_case event strings:
  - `USER_SIGNED_UP` → `user_signed_up`
  - `USER_LOGGED_IN` → `user_logged_in`
  - `USER_LOGGED_OUT` → `user_logged_out`
  - `USER_PROFILE_VIEWED` → `user_profile_viewed`
  - `ACCOUNT_DELETION_SCHEDULED` → `account_deletion_scheduled`
  - `ACCOUNT_RESTORED` → `account_restored`
- Module augmentation of `AnalyticsEventMap` in `@infrastructure/observability/analytics`. It adds an `account` entry typed as the union of the event-name values above.

## Relationships
- The graph neighbors are the account services (`src/modules/account/services/account-deletion.ts`, `logout.ts`, `oauth.ts`, `profile.ts`, `signup.ts`) and `src/modules/account/session/login-observability.ts`. They are the likely emitters of these names, and the file's own comments tie logout, profile view, deletion and restore to those flows. Their contents aren't shown here, so the exact call sites are unverified.
- `tests/unit/infrastructure/observability/analytics.test.ts` and the account integration tests (`oauth-link`, `self-service`, `service`) sit next to this file in the graph. They presumably exercise the events.
- It augments the type map in `@infrastructure/observability/analytics`, the analytics port.

## Notes
- Naming rule: each event name has exactly one emitter. These names live only in this module. The frontend sends only its own browser events and never these.
- `USER_LOGGED_OUT` is emitted server-side because both logout routes are real API requests. Log-out-everywhere reports only a success. A single logout always reports, even when there is no cookie to revoke.
- The account purge deliberately fires no event, because there is no request and no consent behind it.
- The file's header comment points to `docs/understand/analytics.md#naming` for the naming rule and to the frontend's `boilerplate-vue-frontend/docs/operate/umami.md` for the browser events.
