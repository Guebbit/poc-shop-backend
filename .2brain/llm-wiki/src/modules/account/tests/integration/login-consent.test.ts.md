---
source: src/modules/account/tests/integration/login-consent.test.ts
source_sha256: 405028a2a5835a47ebca6248ce5e7dac56ab7f4de19c588ad5edbf3aa26ce0f2
context_sha256: 110fe0a8a74088ab35424dd94ff585f05a07a68a206843ff6f7a4f995839216e
generated_at: 2026-12-14T11:49:52.348118+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/login-consent.test.ts

## Purpose
Integration test that checks which consent decides whether an analytics event is captured for requests that have no session yet: sign-up, login, and restore (by mailed link or at sign-in). The account's stored answer (yes or no) takes priority. The `Analytics-Consent` banner header is used only when the account never answered. Tests call the real routes and spy on the resolved analytics provider's `capture`.

## Key elements
- **Setup/teardown**: `setupTestDb()` sets up the database. Before each test, the file sets `NODE_ANALYTICS_PROVIDER=none` and `NODE_ANALYTICS_REQUIRE_CONSENT=true`, resets the provider, and spies on `resolveAnalyticsProvider().capture`. After each test, it restores the mocks and resets the provider.
- **`loginWith(stored, header, slug)`**: Creates a user, with a stored `analyticsConsent` and `analyticsConsentAt` if given. It then posts to `/account/login`, optionally with the banner header, and expects 200.
- **`signUpWith(box, header, slug)`**: Posts to `/account/signup`, with the form's `analyticsConsent` box and the banner header when given. It expects 201 and returns the created user from `userRepository`.
- **`lockedAccountWith(stored, slug)`**: Creates a verified user and calls `accountUserService.scheduleOwnDeletion` with a request time a minute in the past, putting the account in the pending-deletion state.
- **`restoreByLink(userId, header)`**: Plants an `account-restore` token with `plantToken`, posts it to `/account/restore`, and expects 204.
- **Test groups**:
  - `the login analytics event` expects `user_logged_in`.
  - `the sign-up analytics event` expects `user_signed_up`.
  - `the restore analytics event` expects `account_restored`.

## Relationships
- `src/infrastructure/observability/analytics/index.ts`: provides `resolveAnalyticsProvider` (whose `capture` is spied on) and `resetAnalyticsProvider`.
- `src/modules/users/tests/factories.ts`: provides `createUser`, `PLAIN_PASSWORD` and `userRepository`.
- `src/modules/users/repository.ts`: this is the repository behind `userRepository`. The file uses it to look up users with `findOne` and `findById`.
- `src/modules/users/friends/account.ts`: provides `accountUserService`, whose `scheduleOwnDeletion` is used to lock accounts.
- `src/modules/account/tests/factories.ts`: provides `plantToken`.
- `tests/support/setup-test-db.ts`, `tests/support/http.ts` (`api`) and `tests/support/environment.ts` (`setEnvironment`): provide the test DB, HTTP client and environment overrides. `tests/support/api.ts` is also a neighbor, but this file does not use it directly.

## Notes
- Cases covered:
  - A stored "no" suppresses the event even when the banner header says yes.
  - A stored "yes" sends the event without the header.
  - With no stored answer, the header decides. The test with no header expects no capture.
  - Sign-up follows the same pattern, using the form box instead of the stored answer.
- The sign-in restore test goes through `/account/login` and then `/account/login/restore` with the returned `challenge`. For an account holding a "no", it expects neither the login event nor the restore event.
- The sign-up and restore groups set `NODE_MAIL_TRANSPORT=outbox`.
- The `loginWith` and `signUpWith` helpers use `void request.set(...)`, which sets the header on the same request object without chaining.
