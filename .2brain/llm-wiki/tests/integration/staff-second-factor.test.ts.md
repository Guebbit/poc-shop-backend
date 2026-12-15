---
source: tests/integration/staff-second-factor.test.ts
source_sha256: 7fef39d518b82fd39b75f14e64eee927e08734a9fb74b9af424de6e027e423ee
context_sha256: 24d50b50c5712c0948cc1ba3c22a1908c23f46dd7056ce6e7257b28aecd9eb01
generated_at: 2026-12-14T15:51:21.942245+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/staff-second-factor.test.ts

## Purpose
Integration tests for the rule that a staff role (e.g. `manager`, or the platform `operator`) grants nothing until an authenticator app is enrolled. Until then the account keeps customer powers and can enrol, and staff-only endpoints answer with a dedicated error code. Enrolling unlocks the role on the next request, and disabling the app revokes the API keys minted under it.

## Key elements
- `unarmedStaff(role, email?)` – creates a verified user with the given role, logs in through `/account/login`, and returns the user and a `Bearer` header. The login answers a session, not a 2FA challenge.
- `managerWithKey()` – creates a verified manager, arms an authenticator, logs in, and mints an API key with `read:WebhookSubscription`. Returns the user, bearer and key secret.
- `describe('a staff role without an authenticator app')` – covers these cases:
  - Staff endpoints (`/webhooks/subscriptions`) return 403 `SECOND_FACTOR_ENROLLMENT_REQUIRED`, while `/account` still returns 200.
  - `/account` reports `abilities.secondFactorRequired: true` and omits the role's tenant rules (`WebhookSubscription`).
  - An `editor`, whose rules never include that endpoint, gets a plain 403 `FORBIDDEN`.
  - A role granted to an already signed-in customer via `seedMembership` is gated on the very next request.
  - An operator's platform door (`/observability/audit`) is gated the same way.
  - After TOTP setup and confirm, the staff endpoint returns 200 and `secondFactorRequired` is false.
- `describe('what counts as an authenticator app')` – an authenticator app sets `authenticatorEnabledAt`. A mailed-code (`email`) method sets only `twoFactorEnabledAt`.
- `describe('losing the authenticator app')`:
  - Disabling 2FA via `/account/2fa/disable` revokes the manager's minted key. The test calls `settleOutboxNudges()` before checking.
  - A key whose minter has no app (2FA fields unset directly via `userRepository.updateMany`) resolves without `read:WebhookSubscription`.

## Relationships
- `tests/support/setup-test-db.ts` – `setupTestDb()` is called at module level to prepare the test database.
- `tests/support/http.ts` – `api()` and `loginBearer()` drive the HTTP requests.
- `tests/support/authenticator.ts` – `armAuthenticator` and `TEST_AUTHENTICATOR_SECRET` enrol and authenticate the test app.
- `tests/support/totp.ts` – `codeFor` generates TOTP codes.
- `tests/support/session-epoch.ts` – `forgetSessionEpoch` is used after enrolment.
- `tests/support/credentials.ts` – `credentialOf` resolves an API key secret to its credential, or undefined if revoked.
- `src/modules/users/tests/factories.ts` – `createUser`, `PLAIN_PASSWORD` and `userRepository`.
- `src/modules/access/tests/factories.ts` – `seedMembership` grants tenant or platform roles.
- `src/modules/api-keys/services/api-keys.ts` – `mint` creates the key under test.
- `src/modules/users/friends/account.ts` – `accountUserService` reads and persists the user's 2FA methods when simulating an email method.
- `src/kernel/access/tenant.ts` – `DEPLOYMENT_TENANT_ID` is the tenant for memberships and the mint caller.
- `src/kernel/outbox.ts` – `settleOutboxNudges` waits for asynchronous revocation to finish.

## Notes
- Enrolling ends the session that did it. The test keeps its bearer and calls `forgetSessionEpoch(bearer)`, whereas a real client would swap it.
- Key revocation on disabling 2FA is asynchronous, driven by outbox events, so the test must settle the outbox before asserting.
- Some imports use the `@tests/...` alias, which maps to the `tests/support/` files.
