---
source: src/modules/account/tests/integration/self-service.test.ts
source_sha256: dc8eec87586262234613e5e7633bc734be454a6354b9624ae0f14779196dea35
context_sha256: 5d31e4b0a2b9f5e969ac0765250c56abc2d840ba7232a89fda929e92cf656a76
generated_at: 2026-12-14T11:53:15.116885+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/self-service.test.ts

## Purpose
Integration test suite for the account module's self-service surface: profile update, email change (request/cancel/confirm), password change, session revocation, and email verification. It runs at the service/repository layer against a real test database. Tests are grouped by the invariant each defends. Examples from the visible part:
- A profile update can't touch role, state, or password.
- A wrong current password returns 422, never 401, because a 401 would log out a valid session.
- Only the newest verification link works.

## Key elements
- **Mocked ports**: `jest.mock` replaces the audit port with `auditPortMock()` from `@tests/ports`. It also replaces `emitAnalyticsEvent` in the analytics port with `jest.fn()`. Both are replaced rather than spied on, because `jest.spyOn` can't redefine the non-configurable CommonJS namespace getter under the swc mutation config and Stryker.
- **`setupTestDb()`** and **`afterEach(jest.restoreAllMocks)`**: set up per-test DB state and reset mocks.
- **`readTokens`** (alias of `tokenRowsOf`): reads the stored one-time token rows for a user.
- **`sessionIdOfRow`**: maps a stored session row's `familyId` to the string id used for revocation. It returns `''` when no row is found.
- **`describe('updateProfile')`**: covers these cases:
  - Updating owned fields leaves absent fields untouched.
  - `imageUrl: null` unsets both image fields and calls `imageStore.remove` once with the main url after the save.
  - A deleted account returns 401, not 404.
  - `requestEmailChange` stores the new address as `pendingEmail` without touching `email` or `verifiedAt`.
  - The current address, in any case, returns 409 `EMAIL_ALREADY_CURRENT` and leaves a pending change intact.
  - Requesting the pending address returns 409 `EMAIL_CHANGE_ALREADY_PENDING` and keeps the mailed token.
  - An address used by another user, or pending for another user, returns 409. The first case has code `EMAIL_ALREADY_USED`.
- **`describe('cancelPendingEmailChange')`**: covers these cases:
  - It clears `pendingEmail`.
  - It is a no-op when nothing is pending.
  - It revokes the live email-change token.
  - It emits the audit event `AUTH_EMAIL_CHANGE_CANCELED` only when a change was actually pending.
- Further suites are imported for (for example `confirmEmailChange`, `confirmEmailVerification`, `findLiveToken`/`spendLiveToken`, `withTransaction`, `hashToken`, `accessService`). They lie beyond the visible portion and are not described here.

## Relationships
- Subject under test is `accountService` and the token-type and throttle constants (`PASSWORD_RESET_TOKEN_TYPE`, `RESET_REQUEST_SECONDS`, `EMAIL_VERIFY_TOKEN_TYPE`, `EMAIL_CHANGE_TOKEN_TYPE`, `VERIFY_RESEND_SECONDS`) from `src/modules/account/services/index.ts`.
- It also imports `src/modules/account/services/tokens.ts` (`findLiveToken`, `spendLiveToken`) and `src/modules/account/services/verification.ts` (`confirmEmailChange`, `confirmEmailVerification`) directly.
- Asserts against `accountAuditActions` (`src/modules/account/audit.ts`) and `accountAnalyticsEvents` (`src/modules/account/analytics.ts`).
- Mocks `src/infrastructure/observability/audit.ts` and `src/infrastructure/observability/analytics/index.ts`.
- Spies on `imageStore` (`src/infrastructure/adapters/image-store.ts`). Imports `logger` from `src/infrastructure/adapters/logger.ts`.
- Uses `withTransaction` (`src/infrastructure/runtime/database.ts`) and `hashToken` (`src/infrastructure/security/hash-token.ts`).
- Imports `accessService` (`src/modules/access/index.ts`) and `DEPLOYMENT_TENANT_ID` (`src/kernel/access/tenant.ts`).
- Fixtures come from `src/modules/account/tests/factories.ts` (`plantSession`, `plantToken`, `ageTokenSend`, `sessionRowsOf`, `tokenRowsOf`). The user factories and `userRepository` come from `@modules/users/tests/factories`.
- Test helpers come from `@tests/*`: `setupTestDb`, `testCallerContext`, `asSuccess`/`asReject`, `observePort`, `MISSING_ID`.

## Notes
- Service calls return response objects. Tests unwrap them with `asSuccess` or `asReject` before asserting on `status` and `errors[0].code`.
- Imports are not in the usual order: the `@module` doc comment sits after the first imports.
- The 401-for-deleted-account test cites `openapi.yaml`, which declares no 404 on `PUT/PATCH /account`.
