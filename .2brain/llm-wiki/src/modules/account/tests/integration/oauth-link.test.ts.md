---
source: src/modules/account/tests/integration/oauth-link.test.ts
source_sha256: 70d4cd821a2e0b2c84ce49663905a294389044fc19ee3eed34b24343a5973dfc
context_sha256: c3b5f7e3a31707f650528d5f9a9d3770bd34c811edb664005575c4813d8f720d
generated_at: 2026-12-14T11:50:51.986773+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/oauth-link.test.ts

## Purpose
Integration tests for the OAuth find-or-create logic (`loginOrCreateFromOAuth`) and the signed-in "connect a provider" flow in `src/modules/account/services/oauth.ts`. They run against the real test database (identity lookup, linking `$push`, user creation), which is why they live here and not in `tests/unit` with the pure provider logic.

## Key elements
- **Mocks**
  - `@infrastructure/observability/audit` is replaced with `auditPortMock()` from `@tests/ports`, not spied on.
  - `emitAnalyticsEvent` is replaced with `jest.fn()`, and the rest of the analytics module is kept.
  - `rehostRemoteImage` resolves `undefined`, so only the signup handling of its result is tested and no download happens.
  - `enqueueEmail` is replaced with a fake that pushes `{ to, template, data }` onto `mockOutbox`.
- **`mockOutbox`**: the captured queued mails. It is cleared in `beforeEach`, and `afterEach` calls `jest.clearAllMocks()`.
- **`identity(overrides)`**: builds a verified `OAuthIdentity` (`subject-1`, `oauth-user@example.com`).
- **`oauthAccountsOf(userId)`**: reads `oauthAccounts` through `userRepository.findByIdWithCredentials`, because the schema marks the field `select: false`.
- **`connecting(overrides)`**: creates a verified user and a link token from `startOAuthLink`.
- **Case 1, already-linked identity**: resolves the existing account with outcome `login`. It creates no user and emits no audit or analytics event. Recording a login is the controller's job (`get-oauth-callback.ts`).
- **Case 2, verified email matching an existing account**:
  - The sign-in is refused with `OAuthAccountExistsError`, including for a 2FA account, and nothing is linked.
  - `OAuthEmailUnverifiedError` is raised when the provider doesn't vouch for the email.
  - `OAuthAccountUnverifiedError` is raised when the existing account never proved the address. This guards against pre-account takeover, and the account's `verifiedAt` stays null.
- **Connecting from a signed-in session**:
  - The connect attempt lasts 5 minutes (an `oauth-link` token row).
  - The identity is linked to the account that started the attempt, whatever email the provider holds.
  - It emits the `AUTH_OAUTH_LINKED` audit event.
  - It mails `account.sign-in-method-changed`, naming the provider and containing no URL.
  - The token is single-use, so a replay throws `OAuthLinkExpiredError`.
  - A missing or unknown token throws `OAuthLinkExpiredError`.
  - A link token used while signed in as a different user is refused (this test is cut off in the visible content).

## Relationships
- Tests `src/modules/account/services/oauth.ts`: `loginOrCreateFromOAuth`, `linkProviderToSignedInAccount`, `startOAuthLink`, `presentClaim`, `unlinkOAuthProvider`, and the `OAuth*Error` classes. The visible part exercises only some of these.
- Imports `OAuthIdentity` from `src/modules/account/oauth/providers/port.ts` and the `accountAuditActions` and `accountAnalyticsEvents` constants from `src/modules/account/audit.ts` and `src/modules/account/analytics.ts`.
- Uses `tokenRowsOf` from `src/modules/account/tests/factories.ts` to inspect token rows.
- Uses `createUser` and `userRepository` from `src/modules/users/tests/factories.ts` to seed and check data. `src/modules/users/repository.ts` is the repository behind that `userRepository`.
- Uses `setupTestDb` (`tests/support/setup-test-db.ts`), `testCallerContext` (`tests/support/callers.ts`) and `observePort` (`tests/support/ports.ts`).
- Mocks the audit and analytics ports in `src/infrastructure/observability/audit.ts` and `src/infrastructure/observability/analytics/index.ts`, and the adapter in `src/infrastructure/adapters/remote-image.ts`.

## Notes
- Linking by email match alone is deliberately refused. The comments cite NIST SP 800-63C-4 §3.8.1: linking needs an authenticated session, so the owner connects the provider from their profile.
- The 5-minute lifetime is asserted as a literal rather than the constant the code reads, because it is what the consent flow promises.
- The login branch emits nothing, because the controller knows the real role and session. Emitting here would hardcode `actorRole: 'user'`.
