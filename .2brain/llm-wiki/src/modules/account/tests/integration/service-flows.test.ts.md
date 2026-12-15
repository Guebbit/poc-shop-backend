---
source: src/modules/account/tests/integration/service-flows.test.ts
generated_at: 2026-12-14T11:53:34.960764+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/service-flows.test.ts

## Purpose
Integration tests for the ordinary (happy-path and argument-level rejection) flows of `accountService` from `src/modules/account/services`: signup, login, one-time token issuance, password change, and refresh-token exchange. It complements the sibling `service.test.ts`, which covers security invariants. It runs against a real database via `setupTestDb`, and lives under `account` because the code under test belongs to `account`.

## Key elements
- **Audit port mock**: `jest.mock('@infrastructure/observability/audit', ...)` replaces the module with `auditPortMock()` from `@tests/ports`. It does not use `jest.spyOn`, because that can't redefine the non-configurable getter on a CommonJS namespace import. That fails under the swc mutation config and in Stryker's sandbox.
- **`setupTestDb()`**: sets up the real test database for the whole file.
- **`describe('accountService.signup')`**:
  - A valid signup returns success with the user's email.
  - A password mismatch is rejected with one error.
  - A duplicate email gives 409 `EMAIL_ALREADY_USED`.
  - An invalid email format gives 422.
  - A too-short password gives 422.
  - A breached password (`Password1!`, listed in `rules.breached-passwords.txt`) gives 422. This is the only test proving `signup` calls the breach check.
- **`describe('accountService.login')`**: Correct credentials succeed. A wrong password, an unknown email, and a soft-deleted user (`deletedAt` set) all give 401.
- **`describe('issueToken')`**:
  - It returns a 32-character plaintext token.
  - Only the `hashToken` digest and the token kind are persisted, never the plaintext.
  - The expiry is the given lifetime from now.
  - A `password` token replaces the previous one. `mfa-challenge` tokens accumulate.
- **`describe('passwordChange')`**: A matching, valid password succeeds. A mismatch or a too-short password gives 422. After a change, the new password can be used to log in.
- **`issueRefreshToken()`**: A local helper. It creates a user and returns the value of `startSession(user.id, ['pwd'])`. It uses that return value, not a stored row, because storage only holds a `hashToken` digest.
- **`describe('accountService.refreshAccessToken')`**: Covers the outcomes of exchanging a refresh cookie, driven by a real signed token rather than a stub. Its `beforeEach` sets environment secrets via `setEnvironment` (the visible part sets `NODE_TOKEN_ACCESS`). The rest of the block isn't shown here.

## Relationships
- **`src/modules/account/services/index.ts` (`accountService`)**, **`src/modules/account/services/tokens.ts` (`issueToken`)**, **`src/modules/account/services/password.ts` (`passwordChange`)**: the code under test.
- **`src/modules/account/session/jwt.ts`**: `startSession` and `verifyAccessToken` are used for refresh-token tests.
- **`src/modules/users/tests/factories.ts`**: `createUser`, `PLAIN_PASSWORD`, `REPLACEMENT_PASSWORD` and `userRepository`.
- **`src/modules/account/tests/factories.ts`**: `tokenRowsOf` and `dropSessionOf` inspect or manipulate stored token and session rows.
- **`src/infrastructure/security/hash-token.ts`**: `hashToken` is used to assert the stored digest.
- **`src/infrastructure/http/response.ts`**: the `ResponseSuccess` and `ResponseReject` types, used to narrow results.
- **`src/infrastructure/observability/audit.ts`**: mocked, with `auditPort` imported to inspect audit calls.
- **`src/modules/account/audit.ts` (`accountAuditActions`)** and **`src/modules/account/metrics.ts` (`authRefreshReuseTotal`)**: imported for audit-action and refresh-reuse metric assertions in the refresh tests.
- **`tests/support/callers.ts` (`testCallerContext`)**, plus `@tests/ports` (`auditPortMock`, `observePort`), `@tests/environment` (`setEnvironment`) and `@tests/setup-test-db`: shared test support.
- **`src/modules/users/index.ts`** (`UserDocument` type), **`src/modules/users/model.ts`** and **`src/modules/users/repository.ts`**: the user types and persistence the flows operate on.

## Notes
- Validation failures are 422 throughout, including auth. The test cites `openapi.yaml` as declaring 422 and never 400.
- Results are narrowed with `as ResponseSuccess<...>` or `as ResponseReject` casts after checking `success`.
- Refresh tests set JWT secrets themselves because unit tests don't load dotenv, as `jest.test.ts` also does.
