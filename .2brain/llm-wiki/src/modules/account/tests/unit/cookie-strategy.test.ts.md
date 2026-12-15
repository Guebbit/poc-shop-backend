---
source: src/modules/account/tests/unit/cookie-strategy.test.ts
source_sha256: 8362296841476af3b7662f015d60d43758396d2628978ff87b27939ab01b7633
context_sha256: 93a9ea558b2a78619e4c02e75d9404391476bfa9b101ace8c70d295e3462dd76
generated_at: 2026-12-14T11:58:02.128480+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/cookie-strategy.test.ts

## Purpose
Unit tests for the `cookie` session mode's adapter (`cookieStrategy`). They cover which credential a request names, how a presented session id resolves, and where a minted id is handed back. The session store, the account read and the proof resolver are all mocked. What the queries actually do is left to `src/modules/account/tests/integration/session-modes.test.ts`, which runs against a real store over HTTP.

## Key elements
- **Module mocks** replace these with `jest.fn()` doubles, spreading the real module for everything else:
  - `accountUserService.findAuthenticatableById` and `touchLastActive`
  - the `sessionRepository` methods (`insert`, `findByHash`, `removeByHash`, `touch`, `familyActivity`, `touchFamily`, `removeFamily`, `listLive`)
  - `resolveProof` from `auth-context`, which is replaced entirely
  - `accessService.rolesOf`, which defaults to `{ tenant: null, platform: null }`
- **Helpers and constants:**
  - `USER_ID`, `CUSTOMER` and `SOME_ID` (a well-formed `ses_` + 43 chars id)
  - `sessions`, `users` and `proof`, which are typed views of the mocks made with `asStub`
  - `insertedRow()`, which returns the last row passed to `insert` and throws if there is none
  - `liveRow(overrides)`, which builds a stored `cookie` row that expires in an hour
- **`beforeEach`** calls `jest.resetAllMocks()` (not `clear`, so no leftover resolutions leak between cases). It then re-seeds `rolesOf`, sets the env via `setEnvironment` (`NODE_SESSION_TIME_SHORT=3600`, `NODE_SESSION_TIME_LONG=2592000`) and sets default resolutions for the repository and user doubles.
- **`describe('credentialOf')`:**
  - A `ses_` bearer wins over the cookie.
  - The `Bearer` scheme is matched case-insensitively.
  - A non-session bearer (a JWT) falls back to the cookie.
  - A request with neither yields `undefined`.
- **`describe.each` over `resolveBearer` and `resolveCookie`**, which share the same resolution behaviour:
  - A malformed id gives `{ miss: 'malformed' }` with no lookup.
  - A JWT gives `{ miss: 'revoked' }` with no lookup.
  - The lookup is by `hashToken(id)`, never by the raw id.
  - An unknown id, or a row whose mode is `jwt`, gives `revoked`.
  - An expired row gives `expired`, without a proof call.
  - A live row's stored `authTime` and `amr` go to `resolveProof`, and its context comes back as `ok`. A row with no stored proof is passed as `{ authTime: 0, amr: [] }`.
  - When the account may no longer act, the result is `{ ok: undefined }` and `touch` is not called.
  - `touch` is called only if `lastUsedAt` is missing or more than 61 s old.
  - The returned `sessionClock` is `{ lastActiveAt, startedAt }`. It is the saved stamp when no stamp is written, including when the call is `passive`, and "now" when a stamp is written.
  - A failing `touch` does not break the answer.
- **`describe('issue')`:**
  - It rejects with `User not found` and inserts nothing when the account is missing.
  - A first session on an armed (two-factor) account whose proof lacks the factor is refused, and nothing is stored.
  - The test file continues past this point, and I haven't described the rest of its cases.

## Relationships
- Tests `src/modules/account/session/cookie-strategy.ts` (`cookieStrategy`) directly.
- Imports `SecondFactorRequiredError` and `StaleProofError` from `src/modules/account/session/mint-guard.ts`.
- Mocks `src/modules/account/session/auth-context.ts` (`resolveProof`), which is shared with `jwt` mode.
- Mocks `src/modules/account/repository.ts` (`sessionRepository`; also imports the `NewSessionRow` type) and `src/modules/users/friends/account.ts` (`accountUserService`).
- Mocks `src/modules/access/index.ts` (`accessService`, whose `rolesOf` is stubbed).
- Uses the real `hashToken` from `src/infrastructure/security/hash-token.ts` to build and check digests.
- Uses `asStub` from `tests/support/stub.ts` and `setEnvironment` from `tests/support/environment.ts`.
- Takes `RememberTier` from `src/types/index.ts`.
- Also imports `cookieSet`, `recordingResponse` and `requestWith` from `../strategy-doubles`, which resolves to `src/modules/account/tests/strategy-doubles.ts`.

## Notes
- Each mocked module spreads `jest.requireActual`, so only the listed methods are replaced.
- A stored session is treated as belonging to the mode that issued it. A `jwt`-mode row or a JWT-shaped credential is reported as `revoked`, not forged or malformed. The test's stated reason is that these are left over from a mode switch.
- Expiry is checked on the row itself, because the TTL monitor may not have deleted it yet.
