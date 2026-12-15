---
source: src/modules/account/tests/integration/service-flows.test.ts
source_sha256: b6aec21dbc5b5704ca3dc665a98828e97330d23bd764a56783b3c591cb92dd33
context_sha256: f06785c68ccfaa99878ba966490da9d07f6d545b420c4b581fcb6f10c81d2baa
generated_at: 2026-12-15T06:10:24.336132+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/service-flows.test.ts

## Purpose
Integration tests for the ordinary (happy-path and argument-rejection) flows of `accountService` (from `src/modules/account/services/index.ts`): signup, login, one-time token issuance, password change, and refresh-token exchange. It runs against a real database via `setupTestDb`. The sibling `service.test.ts` covers security invariants. This file covers the everyday paths those invariants sit on. It lives under `account` rather than `users` because the code under test belongs to `account`.

## Key elements
- **`jest.mock('@infrastructure/observability/audit', ...)`**: replaces the audit port with `auditPortMock()` from `@tests/ports`. It does not use `jest.spyOn`, because spying fails on CommonJS namespace getters under the swc mutation config and in Stryker's sandbox.
- **`setupTestDb()`**: sets up the real test database.
- **`describe('accountService.signup')`**: covers these cases:
  - A successful creation.
  - A password mismatch.
  - A 409 `EMAIL_ALREADY_USED`.
  - A 422 for an invalid email.
  - A 422 for a too-short password.
  - A 422 for a breached password. `Password1!` is listed in `rules.breached-passwords.txt`, and this is the only test proving signup calls `assertPasswordNotBreached`.
- **`describe('accountService.login')`**: covers success, a 401 for a wrong password, a 401 for an unknown email, and a 401 for a soft-deleted user.
- **`describe('issueToken')`**:
  - The plaintext token is a 32-character string.
  - Only the `hashToken` digest and its type are persisted.
  - Expiry is about the requested lifetime.
  - A `password` token replaces the previous one. `mfa-challenge` tokens accumulate.
- **`describe('passwordChange')`**: covers success, a 422 for a mismatch, a 422 for a too-short password, and a check that the new password works for login.
- **`issueRefreshToken()`**: helper that creates a user (`refresh@example.com`) and returns the result of `startSession(user.id, ['pwd'])`. It uses that return value directly because storage holds only a `hashToken` digest, never the plaintext JWT.
- **`describe('accountService.refreshAccessToken')`**: covers the three outcomes of exchanging a refresh cookie and the record each leaves. It uses a real signed token. A `beforeEach` sets environment secrets with `setEnvironment`, for example `NODE_TOKEN_ACCESS`. The rest of this block is not shown here.

## Relationships
- **Code under test**:
  - `@modules/account/services` (`accountService`)
  - `services/tokens` (`issueToken`)
  - `services/password` (`passwordChange`)
  - `session/jwt` (`startSession`, `verifyAccessToken`)
- **Fixtures**:
  - `@modules/users/tests/factories` provides `createUser`, `PLAIN_PASSWORD`, `REPLACEMENT_PASSWORD` and `userRepository`.
  - `../factories` provides `tokenRowsOf` and `dropSessionOf`.
  - `@tests/callers` provides `testCallerContext`, which is passed to `signup`.
- **Assertions**:
  - `hashToken` from `infrastructure/security/hash-token` checks that the stored digest matches.
  - `ResponseSuccess` and `ResponseReject` from `infrastructure/http/response` are used to type-cast results.
  - `UserDocument` from `@modules/users` types the user returned in success responses.
- **Audit and metrics**:
  - `infrastructure/observability/audit` is mocked.
  - `accountAuditActions` (`../../audit`) and `authRefreshReuseTotal` (`account/metrics`) are imported, together with `observePort` from `@tests/ports`. Their use falls in the part of the file not shown.

## Notes
- Validation failures return 422, not 400, in line with `openapi.yaml`, which never declares 400.
- Login failures (wrong password, unknown email, soft-deleted user) all return 401.
- `PLAIN_PASSWORD` must stay a non-breached value. `Password1!` is deliberately reserved for the breached-password test.
- Refresh tests use real signed tokens because verification consults the user document. Secrets are set in the test because unit tests don't load dotenv.
