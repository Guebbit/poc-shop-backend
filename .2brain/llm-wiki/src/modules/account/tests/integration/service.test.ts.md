---
source: src/modules/account/tests/integration/service.test.ts
source_sha256: a949ba56b7f6cbdcab956453f98c0243e26ffd7262c79b2e621f255fc8a764dc
context_sha256: 26d53fa93a2e2b946f4271e6491b4185d2a0fef902657219c3699567b5df1b93
generated_at: 2026-12-14T11:53:53.600588+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/service.test.ts

## Purpose
Integration tests for `accountService` (`src/modules/account/services/index.ts`) that run against a real test database. They are grouped by the security invariant each one defends, not by function. The invariants named in the header are:
- The two login failures must be indistinguishable, so the endpoint can't be used to enumerate accounts.
- A soft-deleted account must not log in.
- A password must never be stored as it arrived.

The header covers signup, login, password change and bulk token removal. The visible part of the file only reaches the signup tests.

## Key elements
- **`jest.mock('@infrastructure/observability/analytics', …)`**: replaces `emitAnalyticsEvent` with a `jest.fn()` and keeps the rest of the real module. `jest.spyOn` can't redefine the non-configurable getter that a CommonJS namespace import exposes.
- **`setupTestDb()`**: sets up the test database for the suite.
- **`describe('signup')`** covers:
  - Creation and persistence: the account is returned and also found via `userRepository.findOne`.
  - Strict body: an unknown field such as `role` gives 422 and creates nothing.
  - Password hashing: the stored password (read with `findOneWithCredentials`) is not the plaintext and matches the argon2id PHC prefix `$argon2id$v=19$m=19456,t=2,p=1$`. The test guards against the `pre('save')` hook failing to fire.
  - Validation: a mismatched confirmation, a bad email, a too-short username, a too-short password and `termsAccepted: false` each return 422 with errors. The invalid-input cases run through `it.each`.
  - Conflict: a duplicate email returns 409, not 422.
  - **`NODE_ANTIBOT_EMAIL_POLICY`** (nested `describe`):
    - Unset, a disposable domain (mailinator) still signs up.
    - Set to `'disposable'`, signup returns a success envelope with `isNew: true` but nothing is persisted.
  - Image: an absent image is stored as no `imageUrl` field, never `''`.
  - Terms and consent: `termsAcceptedAt`, `termsVersion` (`'1'`) and `analyticsConsent`/`analyticsConsentAt` are recorded. A later test stamps a configured `NODE_TERMS_VERSION` using `withEnvironmentOverrides`.

## Relationships
- **`src/modules/account/services/index.ts`** (`accountService`): the unit under test. `src/modules/account/services/tokens.ts` (`issueToken`) and `src/modules/account/services/password.ts` (`passwordChange`) are also imported, as is `hashToken` from `src/infrastructure/security/hash-token.ts`.
- **`src/modules/users/tests/factories.ts`**: provides `createUser`, `userRepository` and the password constants `PLAIN_PASSWORD`, `PASSPHRASE_PASSWORD` and `REPLACEMENT_PASSWORD`. `src/modules/users/repository.ts` is the repository behind that `userRepository`.
- **`src/modules/account/tests/factories.ts`**: provides `plantSession`, `plantToken`, `sessionRowsOf`, `tokenHashesOf` and `tokenRowsOf`, which are not used in the visible signup tests.
- **`src/infrastructure/observability/analytics/index.ts`** and **`src/modules/account/analytics.ts`**: the analytics port is mocked, and `accountAnalyticsEvents` is imported for event assertions.
- **`tests/support/*`**:
  - `setup-test-db.ts`: DB lifecycle.
  - `callers.ts`: `testCallerContext`.
  - `response.ts`: `asSuccess` and `asReject` narrow the service result.
  - `ports.ts`: `observePort`.
  - `environment.ts`: `setEnvironment` and `withEnvironmentOverrides`.

## Notes
- Several tests state their reason in comments. For example, the 409 status is the contract that drives "email taken" in the UI. The disposable-email response is built from an unsaved document, and `post-signup.ts` reads its `isNew` flag.
- The anti-bot policy test sets the environment variable explicitly to `undefined` to prove the policy is off by default.
