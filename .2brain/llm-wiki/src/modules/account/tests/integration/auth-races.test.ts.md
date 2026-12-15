---
source: src/modules/account/tests/integration/auth-races.test.ts
source_sha256: 5902f76da559a9c3e074b6fe2bbf4fa790aac02e5a061cc3d2b8eec86828a7e8
context_sha256: c2df16fd27d87ea9389f462e460f571d8ea8c75008acebfd73a6f2affea8d4a1
generated_at: 2026-12-14T11:46:55.552886+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/auth-races.test.ts

## Purpose
Integration test suite for concurrency on the account endpoints. It fires N genuinely concurrent requests through the mounted app and asserts invariants (for example, "exactly one user exists"), never orderings (for example, "the first request won"). It covers three scenarios (R1, R4, R5) plus a concurrent OAuth signup case. The header notes that the contended cases were measured over 20 runs at N=10, so the tests do exercise real races.

## Key elements
- **`setupTestDb()`**: sets up the test database for the file.
- **R1, concurrent signups for one address**:
  - Asserts exactly one account exists after the race.
  - Asserts the split is one 201 and `RACE_SIZE - 1` 409s.
  - Asserts the surviving account can log in.
  - Asserts a serial duplicate signup still returns 409.
  - The header says the fix needs both `unique: true` on `users_email` and the E11000 → 409 branch in `databaseErrorInterpreter`.
- **R4, concurrent logins for one account**:
  - Asserts N logins leave N session rows.
  - Asserts the session token hashes are distinct.
  - Asserts concurrent `DELETE /account/sessions` calls leave zero sessions.
- **`issueSession()`**: helper that creates a user, logs in, and returns the user and the `__Host-session=` cookie.
- **`startAttempt()`**: helper that begins an OAuth flow at `/account/oauth/fake` and returns a function that performs the callback request, so callbacks can overlap. It forwards the `__Host-oauth_state` and `__Host-oauth_verifier` cookies.
- **OAuth signup race**: registers the fake provider in `beforeAll`. It races N callbacks for one identity and asserts:
  - Every response is a 302 and none is a 500.
  - Each response is either a session cookie or an `error` of `provider_error` or `account_exists`.
  - Exactly one user exists for `oauth.demo@example.com`.
  - A retry signs in.
- **R5, concurrent refresh-token rotation with the same cookie**:
  - Every racer gets a 200.
  - Every racer receives a distinct rotated `__Host-session` cookie.
  - Exactly one superseded ancestor is left behind, because `supersede` claims atomically. The file is cut off partway through this last test, so later R5 cases are not covered here.

## Relationships
- **`tests/support/http.ts`, `tests/support/callers.ts`, `tests/support/cookies.ts`**: supply the `api()` request helper, `testCallerContext`, and the `cookieHeader`/`setCookie` helpers.
- **`tests/support/race.ts`**: supplies `raceN`, `RACE_SIZE`, `countStatus` and `expectNoServerErrors`. Its header explains the choice of settled-promise handling, why `--runInBand` is irrelevant, and why 429 is asserted against.
- **`tests/support/rate-limit-harness.ts`**: `withReloadedRateLimits` is imported. Its use is not visible in the shown portion.
- **`tests/support/setup-test-db.ts`**: provides `setupTestDb`.
- **`src/modules/users/tests/factories.ts`**: provides `createUser`, `PLAIN_PASSWORD`, `REPLACEMENT_PASSWORD` and `userRepository`, which is used for `count`.
- **`src/modules/account/tests/factories.ts`**: provides `plantToken`, `sessionHashesOf`, `sessionRowsOf` and `tokenTypesOf`. The session-row helpers are used for the R4 assertions.
- **`src/modules/account/oauth/providers/index.ts`**: `registerOAuthProvider` registers the fake provider.
- **`scenarios/support/doubles/account/oauth-fake.ts`**: provides `fakeOAuthProvider`.
- **`src/modules/account/services/index.ts`**: `accountService` is imported. Its use is not visible in the shown portion.

## Notes
- The tests assert outcomes that hold whichever request wins, never which one wins.
- The R1 tests need both guards. Without the unique index, several signups get a 201. Without the E11000 → 409 mapping, the losers get 500s.
- R5 is a decision to prove, not a race to close. The header says `supersede` in the account repository lets exactly one exchange of a token win atomically. Racers presenting the same refresh cookie within `NODE_TOKEN_ROTATION_GRACE_MS` are reissued their own sibling tokens rather than rejected as theft.
- OAuth race losers may land on `provider_error` (unique index) or `account_exists` (email match, which sign-in never links). A retry then finds the identity and logs in.
