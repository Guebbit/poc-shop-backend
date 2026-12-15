---
source: src/modules/account/tests/contract/login-paths.contract.test.ts
source_sha256: 153c18860659d726dab3bef8fe80134aa0696b92e75b60290a031bb35dfbb621
context_sha256: 6ed5b3e11ab6d50fbe0a517626f0c205a85803332cdcdcf8cefbbd25a7e5860a
generated_at: 2026-12-14T11:44:44.404844+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/contract/login-paths.contract.test.ts

## Purpose
A contract test that checks the invariants every way of getting a session shares, using one table per rule instead of one test per entry point or bug. Entry points are password login, OAuth login, and session continuation (refresh in `jwt` mode, or the next request in `cookie` mode). It covers two rules: refusal of deactivated or soft-deleted accounts, and correct audit and metric recording on successful login. It also has a section on accounts with a second factor armed (the file is cut off there in the source I was given).

## Key elements
- **`LoginPath` interface**: describes one entry point.
  - `name`: the title used in `describe.each`.
  - `attemptRefused(kind, auditSpy)`: puts an account in a bad state, clears the audit spy, then attempts the path.
  - `assertRefused(response)`: checks the path-specific refusal shape.
  - `attemptSuccess?(role)`: logs in a healthy account and returns `{ response, userId }`.
  - `successStatus?`: the expected status for a successful attempt.
- **`passwordPath`**: `POST /account/login`. A refusal returns 401. A success returns 200.
- **`oauthPath`**: the start → callback round trip through the fake provider, for an already-linked identity. A refusal is a 302 whose `location` contains `error=`, with no `__Host-session` or `isAuth` cookie. A success returns 302.
- **`continuationPath`**: logs in, then deactivates or soft-deletes the user in the DB, then continues the session. It calls `POST /account/refresh` in `jwt` mode or `GET /account` in `cookie` mode, and expects 401. Its name depends on `getSessionMode()`. It has no success entry.
- **Refusal table** (`describe.each` over all three paths, for `deactivated` and `soft-deleted`): asserts the refusal shape and that no `AUTH_LOGIN` audit event has `outcome: 'success'`.
- **Success table** (password and OAuth only): for `admin` and `customer` memberships, asserts the expected status and exactly one `AUTH_LOGIN` audit event. The event must carry the right `actorUserId` and an `actorRole` of `admin` or `user`. It also asserts `authLoginTotal.inc` was called with `{ status: 'success' }`.
- **Helpers**:
  - `fakeLogin`: runs the start and callback round trip.
  - `attemptCookies`: builds the `Cookie` header from the `__Host-oauth_state` and `__Host-oauth_verifier` cookies.
  - `badState`: returns the document overrides for each refused state.
  - `armed`: returns the two-factor fields that `createUser` accepts.
  - `ARMED_ATTEMPTS`: a list of attempts that must stop at the second-factor challenge. The password and OAuth entries are visible.
- **Constants**: `FAKE_OAUTH_EMAIL` and `FAKE_OAUTH_PROVIDER_ID` are the fixed identity of the fake provider.

## Relationships
- `@tests/contract` (`tests/support/contract.ts`) is imported for its side effects. `setupTestDb` (`tests/support/setup-test-db.ts`) provides the test database.
- `tests/support/http.ts` supplies `api()` for the real-route supertest calls. `tests/support/cookies.ts` supplies `setCookie` and `cookieHeader`.
- `tests/support/ports.ts` supplies `auditPortMock()`, which is used as the mock factory for `@infrastructure/observability/audit` (`src/infrastructure/observability/audit.ts`). It also supplies `observePort`, which wraps `emitAuditEvent` as the audit spy.
- `src/modules/users/tests/factories.ts` supplies `createUser` and `PLAIN_PASSWORD`. It is also where `userRepository` is imported from. `userRepository` (`src/modules/users/repository.ts`) is used to link OAuth accounts and to load and save a user to put it in a bad state.
- `src/modules/account/oauth/providers/index.ts` supplies `registerOAuthProvider`, which registers `scenarios/support/doubles/account/oauth-fake.ts` as the `fake` provider.
- `src/modules/account/audit.ts` supplies `accountAuditActions`.
- `src/modules/account/metrics.ts` supplies `authLoginTotal`.
- `src/modules/account/session/config.ts` supplies `getSessionMode`.
- `tests/support/api.ts` is a listed neighbor, but the visible portion of the file does not show a direct use of it.

## Notes
- The audit module is replaced with `jest.mock` and `auditPortMock()` instead of `jest.spyOn`. A CommonJS namespace import exposes non-configurable getters that `spyOn` cannot redefine under every transform the repo uses.
- `auditSpy` is cleared just before the call under test. This stops the setup login in the continuation path from being counted as the refused attempt's audit.
- A refused password login still audits an `AUTH_LOGIN` failure, deliberately matching a wrong password. The test therefore only forbids a *success* event.
- Refresh is left out of the success table on purpose. It audits `AUTH_TOKEN_REFRESHED` and increments `auth_refresh_total`, which is a different rule from the shared `recordLoginSuccess` one.
- The `fake` OAuth provider is registered in `beforeAll` because production seeds no such entry. `afterEach` calls `jest.restoreAllMocks()`.
- `continuationPath.name` is computed at module load from `getSessionMode()`.
