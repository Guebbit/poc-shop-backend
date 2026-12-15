---
source: src/modules/api-keys/tests/integration/revoked-by-authenticator-removal.test.ts
source_sha256: 7f6bd0ff73cc7cdc39c5d497fba9afb4efe0b4d903d13450e93c344cc1a03e62
context_sha256: 084c508408bb2990de03837b6e1efe3424bed30d891847edc040ad899bd97326
generated_at: 2026-12-14T12:11:57.627414+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/tests/integration/revoked-by-authenticator-removal.test.ts

## Purpose
Integration test that checks the `account.authenticator_removed` outbox event is written in the same transaction as the removal of an account's last TOTP authenticator app. The event must exist exactly when the factor is gone. The test uses the `api-keys` module's revocation of keys as evidence that the event is actually consumed.

## Key elements
- **Setup:** `setupTestDb()` prepares the test DB. `apiKeysModule.onRegistered?.()` installs the credential resolver, as a real boot does. `NODE_MAIL_TRANSPORT` is set to `log` before each test, and `jest.restoreAllMocks()` runs after each.
- **`transientFailure()`:** builds a `MongoServerError` labelled `TransientTransactionError`, so the driver retries the whole transaction.
- **`adminWithAppAndKey()`:** creates a verified admin and mints an API key (`read:WebhookSubscription`, expires in 7 days) through `mint`. It then logs in, runs TOTP setup and confirm via HTTP, and clears the session epoch. It returns the user, the bearer token, the backup codes and the key secret.
- **`disable(bearer, code)`:** `POST /account/2fa/disable` with a backup code.
- **`enabledAtOf(userId)`:** reads `twoFactorEnabledAt` through `userRepository.findByIdWithCredentials`.
- **`removalEvents()`:** counts `account.authenticator_removed` documents in `outboxEventModel`.
- **Test cases:**
  - Disabling 2FA returns 200 and writes exactly one event. After `settleOutboxNudges()`, `credentialOf(secret)` is gone, so the key was revoked.
  - A transient failure from `writeTwoFactor` (rejected once) is retried. `writeTwoFactor` is called twice, with one event and 2FA disabled.
  - A failing `outboxEventModel.create` returns a status of 500 or higher. No event is written and `twoFactorEnabledAt` is still a `Date`, so the app stays armed.
  - A user with no staff role can enable and disable 2FA and gets 200, but no event is written.

## Relationships
- `@tests/http` (`api`), `@tests/setup-test-db`, `@tests/environment`, `@tests/totp`, `@tests/credentials` (`credentialOf`) and `@tests/session-epoch` (`forgetSessionEpoch`) supply the test harness.
- `@kernel/outbox` provides `outboxEventModel` and `settleOutboxNudges`.
- `@kernel/access/tenant` provides `DEPLOYMENT_TENANT_ID`, and `@kernel/permissions` provides `permissionsOfRole`. Both are used to build the caller context.
- `@modules/api-keys/module` and `services/api-keys` (`mint`) supply the module registration and key creation.
- `@modules/users/tests/factories` provides `createUser`, `userRepository` and `PLAIN_PASSWORD`.
- `TenantCallerContext` is imported from `@types`.

## Notes
- The first test settles the outbox nudges before asserting revocation, because the revocation happens asynchronously after the event.
- The failure tests spy on `userRepository.writeTwoFactor` and `outboxEventModel.create` with `mockRejectedValueOnce`, so each failure is injected once.
- The test titles refer to "staff member". Staff status comes from the `admin` role passed to `createUser`.
