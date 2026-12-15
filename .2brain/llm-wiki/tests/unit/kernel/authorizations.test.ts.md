---
source: tests/unit/kernel/authorizations.test.ts
source_sha256: e7e1cfe218ba30fe639517aa144f565e2bafbee958b5dd8e87a4d2f79f195838
context_sha256: 10071d5f758ce65c5ecce1a7e137408868b02995a99e0aebd020f245acc8c1a8
generated_at: 2026-12-14T16:32:35.912978+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/authorizations.test.ts

## Purpose
Unit tests for the authorization middlewares in `src/kernel/middlewares/authorizations.ts`. The suite checks that `getAuth`, `isAuth` and `requirePermission` fail in deliberately different ways. `getAuth` identifies the caller optionally, `isAuth` requires identification, and `requirePermission` requires elevation. The response layer is real, so the asserted status codes are the ones a client would receive. Only the audit sink and the JWT/DB boundaries are stubbed.

## Key elements
- **Imported middlewares under test:** `getTokenBearer`, `getAuth`, `isAuth`, `isAuthOrCredential`, `requirePermission`, `requirePermissionViaCookie`, `requireSessionViaCookie`, `stillHoldsRuleViaCookie`, `stillSignedInViaCookie`, `requireFreshAuth` and `requireFreshAuthWhen`.
- **Audit mock:** `jest.mock` of the audit module keeps `buildAuditEvent` and `coreAuditActions` real and replaces `emitAuditEvent`. It also reroutes `recordAudit` into the mocked `emitAuditEvent`, and `recordAuditLine` into a separate `mockLoggedAuditLine` spy for log-only refusals.
- **Resolver fakes:** `registerAuthResolver` is given jest mocks (`fromAccessToken`, `fromRefreshToken`, `recheckFamily`, `clearDeadCookie`) plus a toggleable `cookieAuthenticates` flag. `registerCredentialResolver` is given `fromBearerToken` for the `sk_...` API-key branch. The aliases `mockedVerifyAccessToken`, `mockedVerifyRefreshToken` and `mockedResolveCredential` point at these mocks.
- **Resolver contract used by the fakes:**
  - `{ miss }` means the token is bad.
  - `{ ok: undefined }` means the token is valid but names nobody.
  - A rejection is a fault and is routed to `next(error)`.
- **Constants and helpers:**
  - `ADMIN_ONLY_ACTION` and `ADMIN_ONLY_SUBJECT` are `['delete', 'ApiKey']`, a key only admins hold.
  - `runLocalesStaffGuard` runs `requirePermission('display', 'Locale')` for a given `AuthContext`.
  - `makeRequest` builds a request stub with an `Authorization` header, `authContext`, `sessionVia` and `caller` (derived via `callerInScope(..., 'tenant')`).
  - `makeCookieRequest` carries a `__Host-session` cookie.
  - `makeCredentialRequest` carries `caller` and `credentialId` with no `authContext`.
  - `makeStepUpResponseStub` and `staleRequest` support step-up tests. `staleRequest` builds a session with `authTime` 999 seconds old.
  - `nowSeconds` returns epoch seconds.
  - `runUntilNext` and `runUntilRefused` drive async middleware to completion.
- **Test groups visible:** `getTokenBearer` and the start of `getAuth`. The `getTokenBearer` tests cover:
  - Stripping the `Bearer` prefix.
  - Case-insensitive scheme matching.
  - Returning undefined for a missing header or a missing token.
  - Returning undefined for other schemes or a malformed value.
  - The `getAuth` tests start with the no-token case: `next()` is called once, no auth context is set, and the JWT boundary is not touched.

## Relationships
- **`src/kernel/middlewares/authorizations.ts`:** the module under test.
- **`src/kernel/authentication.ts`:** supplies `registerAuthResolver` and `registerCredentialResolver`. The tests use them to install fake resolvers instead of the real account and api-keys implementations.
- **`src/infrastructure/observability/audit.ts`:** its sink is mocked, while `buildAuditEvent` and `coreAuditActions` stay real. `emitAuditEvent` is asserted against.
- **`src/infrastructure/observability/security-events.ts`:** `securityEventsTotal` and `staleCredentialsTotal` are imported, presumably to assert metric counters.
- **`src/kernel/permissions.ts`:** `callerInScope` builds the `caller` on request stubs.
- **`src/types/auth-context.ts` and `src/types/index.ts`:** supply the `AuthContext` and `Caller` types, imported via `@types`.
- **`tests/support/*`:**
  - `stub.ts` provides `asStub`.
  - `clock.ts` provides `freezeDate`.
  - `express.ts` provides `makeResponseStub`.
  - `callers.ts` provides `asCustomer` and `asAdmin`.

## Notes
- The file starts with the header `// requires-module: users, observability, locales, api-keys`.
- The audit mock reroutes `recordAudit` because the real one closes over its own module's `emitAuditEvent`, which the override would not affect.
- Request stubs set both `authContext` and `caller`, because a stub with only the session would let a guard pass while the audit trail attributed every denial to nobody.
- The doc comment says the 401 and 403 bodies are generic and that the refusal reason is recorded only in the audit trail.
- `getAuth` must call `next()` exactly once on every path, or the request hangs.
- Some leftover helpers and aliases (`mockedVerifyAccessToken`, `makeStepUpResponseStub`, a dangling response-stub comment) are retained for existing cases.
