---
source: src/modules/account/tests/integration/reset-terms.test.ts
source_sha256: c8eccdcee94aa36dbf728b331952fcf00f190e9b2eb4e4c279e1fd7786e9fd15
context_sha256: 1184d251c8b31e472d292104c59a2b5c392b1f81f9c6ef765f2b69f59e27a21c
generated_at: 2026-12-14T11:52:32.959360+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/reset-terms.test.ts

## Purpose
Integration tests for the Terms record on the password-reset confirm path. An account created by staff has no Terms record, so its holder's first password set is where the record gets made. The file covers both the service (`accountService.completePasswordReset`) and the HTTP route (`POST /account/password/reset/confirm`).

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `fieldsOf(errors)`: maps error entries to `details.field`, so tests can assert which fields a 422 names.
- `confirm(link, termsAccepted?)`: wraps `accountService.completePasswordReset`. It passes `REPLACEMENT_PASSWORD` as both the password and its confirmation, along with `testCallerContext`.
- **Service, account with no Terms record:**
  - Without the tick, the call is refused with 422 and names `termsAccepted`. The same link still works afterwards when retried with the tick (200).
  - With the tick, `termsAcceptedAt` is set to a `Date` and `termsVersion` is set to the `NODE_TERMS_VERSION` in force. The test overrides it to `'2026-11'`.
  - A dead link gets the "Invalid or expired token, please try again." refusal and never a `termsAccepted` error.
- **Service, account that already accepted:** the `termsAccepted` argument is ignored and the earlier `termsAcceptedAt` is left unchanged.
- **Route:**
  - For an account with no record, a request without `termsAccepted` returns 422 naming `termsAccepted`. A request with `termsAccepted: true` returns 204.
  - `termsAccepted: false` returns 422.

## Relationships
- `@modules/account/services` (`accountService`): the service under test.
- `../factories` (`plantToken`): plants a `'password'` reset token for a user under a known link string.
- `@modules/users/tests/factories`: supplies `createUser`, `REPLACEMENT_PASSWORD` and `userRepository`.
- `userRepository`: reads the stored user back (`findOne({ email })`) to check the Terms fields. It comes from the users factories, not directly from `src/modules/users/repository.ts`.
- `tests/support` helpers (imported through `@tests/*` aliases):
  - `setup-test-db`: database setup.
  - `http`: `api()` for route requests.
  - `callers`: `testCallerContext`.
  - `response`: `asReject` and `asSuccess` for unwrapping service results.
  - `environment`: `withEnvironmentOverrides`, used to set `NODE_TERMS_VERSION`.

## Notes
- The service returns status-bearing results: 200 on success, 422 on refusal. The route answers 204 on success.
- Each test uses a distinct email and link string, so tests don't collide.
