---
source: src/modules/account/tests/unit/jwt-strategy.test.ts
source_sha256: 67d5f652882ab8eadc24b43c437ed2d9a22dd984ead4853097fc9a0d77d6c28f
context_sha256: 8aa39569ab869504197765f5b0302b03f33084035263f7623bd5cc64dfab040a
generated_at: 2026-12-14T11:59:03.300658+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/jwt-strategy.test.ts

## Purpose
Unit tests for the `jwt` mode session adapter (`src/modules/account/session/jwt-strategy.ts`). They check the wiring between the session strategy port and the token layer. That covers which mint a login uses and which a re-mint uses, which cookie gets which value, and how a token refusal becomes a resolver "miss" while a store outage stays a thrown rejection. The token layer itself is tested in `./session-jwt.test.ts` and is mocked out here.

## Key elements
- **Module mocks**
  - `@modules/account/session/jwt` is replaced with `jest.fn()` doubles. The real `TokenRejection` class is kept.
  - `@modules/account/repository` keeps the real module but swaps the `sessionRepository` methods used by the strategy for mocks.
  - `session/auth-context` is replaced so that `resolveProof` is a mock.
- **Typed doubles**
  - `tokens`, `sessions` and `proof` are cast with `asStub` to give typed access to the mocks.
  - `USER_ID`, `FAMILY_ID` and `CUSTOMER` are shared fixtures. `CUSTOMER` has null tenant and platform roles.
- **`beforeEach`**
  - Runs `jest.resetAllMocks()`, then sets `NODE_SESSION_TIME_MEDIUM=86400`.
  - Gives each double a default happy-path value.
- **`describe('issue')`**
  - Checks that login mints via `startSession`, not `continueSession`.
  - Checks that `__Host-session` and `isAuth` are session cookies with no `maxAge`.
  - Checks that a `remember` tier sets `maxAge` to 86,400,000 ms on both cookies.
  - Checks that the `bearer` transport is ignored and still returns `{ token }`.
- **`describe('reissue')`**
  - Checks that it re-mints through `continueSession`, keeping the remember tier read from the presented refresh cookie.
  - Checks that it retires the old row via `removeByHash(hashToken(...))`.
  - Checks that with an existing session row it continues the same `familyId` and `expiresAt`, then calls `removeFamilyExcept`.
  - Checks that it takes the tier from `snapshot` when the row is already gone.
  - Checks that it still answers the new token when retiring the old session fails.
- **`describe('remint')`**
  - Checks that it sets a fresh refresh cookie and returns `{}` with no access token.
  - Checks that a failed re-mint resolves `{}` and sets no cookie.
- **`describe.each` over `resolveBearer` (`verifyAccessToken`) and `resolveCookie` (`verifyRefreshToken`)**
  - Checks that verified claims (`sub`, `auth_time`, `amr`) go to `resolveProof` and the result comes back as `{ ok }`.
  - Checks that a `TokenRejection` becomes `{ miss: reason }` and `resolveProof` is not called.
  - Checks that a generic error propagates as a rejection.
- **`describe('resolveBearer and the session it names')`**
  - Its `beforeEach` stubs a valid access-token verification and a customer proof.
  - The visible part of the file ends partway through this block, so its cases aren't covered here.

## Relationships
- Tests `jwtStrategy` from `src/modules/account/session/jwt-strategy.ts`.
- Mocks `src/modules/account/session/jwt.ts` (the token layer) and `src/modules/account/session/auth-context.ts` (`resolveProof`).
- Mocks the `sessionRepository` methods in `src/modules/account/repository.ts`.
- Uses `hashToken` from `src/infrastructure/security/hash-token.ts` to compute the expected hashes.
- Uses `recordingResponse`, `requestWith` and `cookieSet` from `src/modules/account/tests/strategy-doubles.ts`.
- Uses `asStub` from `tests/support/stub.ts` and `setEnvironment` from `tests/support/environment.ts`.
- Uses `RememberTier` from `src/types/index.ts`.

## Notes
- `jest.mock` calls sit above the imports of the mocked modules, which is needed for the mocks to take effect.
- The repository mock spreads the real module, so only the listed `sessionRepository` methods are faked.
- The suite separates token refusal (a `TokenRejection` becomes a miss) from infrastructure failure (rethrown). This lets the guard tell a bad token from an outage.
