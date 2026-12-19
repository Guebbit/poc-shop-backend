---
source: src/modules/account/tests/integration/auth-races.test.ts
source_sha256: 5902f76da559a9c3e074b6fe2bbf4fa790aac02e5a061cc3d2b8eec86828a7e8
context_sha256: c2df16fd27d87ea9389f462e460f571d8ea8c75008acebfd73a6f2affea8d4a1
<<<<<<< HEAD
generated_at: 2026-12-14T11:46:55.552886+00:00
=======
generated_at: 2026-12-19T06:19:22.848548+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/auth-races.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Integration test suite for concurrency on the account endpoints. It fires N requests that are genuinely in flight through the mounted app and asserts invariants (e.g. "exactly one user exists"), never orderings (e.g. "the first request won"). It covers three cases (R1, R4, R5) and records that the races were measured as actually contended at N=10 over 20 runs, since a race test that never races measures nothing.

## Key elements
- **R1, concurrent signups for one address:**
  - Asserts exactly one account exists afterwards.
  - Asserts the responses split into one 201 and `RACE_SIZE - 1` 409s.
  - Asserts the surviving account can still log in.
  - Asserts a serial duplicate signup still gets the friendly 409.
  - The file's header comment says this requires both `unique: true` on `users_email` and the E11000 → 409 branch in `databaseErrorInterpreter`. The index alone turns the duplicate into a 500.
- **R4, concurrent logins for one account:**
  - Asserts `RACE_SIZE` logins leave `RACE_SIZE` session rows.
  - Asserts the session hashes are distinct.
  - Asserts a racing `DELETE /account/sessions` leaves zero sessions.
- **`issueSession()`:** helper that creates a user, logs in, and returns the user plus the `__Host-session=` refresh cookie.
- **`startAttempt()`:** helper that performs an OAuth start (`GET /account/oauth/fake`) and returns a thunk for the matching callback request. The callbacks are built apart so they can overlap. It carries the `__Host-oauth_state` and `__Host-oauth_verifier` cookies.
- **Simultaneous OAuth signups for one identity:**
  - Registers the fake provider in `beforeAll`.
  - Every callback must answer 302, either with a session cookie or with an `error` of `provider_error` or `account_exists`. A 500 fails the test.
  - Asserts exactly one user exists for `oauth.demo@example.com`.
  - Asserts a retry then signs in.
- **R5, concurrent refresh-token rotation with the same cookie:**
  - Asserts all `RACE_SIZE` simultaneous `POST /account/refresh` calls return 200, with none rejected as theft.
  - Asserts each racer gets a distinct rotated `__Host-session` cookie.
  - Asserts exactly one superseded ancestor is left behind, per the `supersede` atomic claim. The visible content ends partway through this test.

## Relationships
- `tests/support/race.ts` (`@tests/race`) supplies `raceN`, `RACE_SIZE`, `countStatus` and `expectNoServerErrors`. The header defers to it for why the races are collected as they are and why 429 is asserted against.
- `tests/support/http.ts` (`@tests/http`) supplies `api()`, used for every request.
- `tests/support/setup-test-db.ts` supplies `setupTestDb()`, called at module level.
- `tests/support/cookies.ts` supplies `cookieHeader` and `setCookie`, used to carry and inspect OAuth and session cookies.
- `tests/support/callers.ts` supplies `testCallerContext`, and `tests/support/rate-limit-harness.ts` supplies `withReloadedRateLimits`. Both are imported, but no use is visible in the shown portion.
- `src/modules/account/services/index.ts` supplies `accountService`, also imported with no visible use.
- `src/modules/users/tests/factories.ts` supplies `createUser`, `PLAIN_PASSWORD`, `REPLACEMENT_PASSWORD` and `userRepository`. The tests use it to count users by email.
- `src/modules/account/tests/factories.ts` supplies `plantToken`, `sessionHashesOf`, `sessionRowsOf` and `tokenTypesOf`, which inspect session and token state directly.
- `src/modules/account/oauth/providers/index.ts` supplies `registerOAuthProvider`. `scenarios/support/doubles/account/oauth-fake.ts` supplies `fakeOAuthProvider`, which is registered under the name `fake`.
- `src/modules/users/repository.ts` is a graph neighbor, but the visible content does not import it directly. The user-count assertions go through `userRepository` from the users test factories.
- The header also refers to `supersede` and `databaseErrorInterpreter`. These are the code under test and are not imported here.

## Notes
- The OAuth test's loser outcomes are intentionally permissive. A loser may hit the unique index (`provider_error`) or find the winner's account by email (`account_exists`), and the retry then finds the identity and logs in.
- The header records that R4's read-modify-write shape lost a token in 20/20 runs, while `$push`/`$pull` lost none. The tests probe this by counting rows.
- R5 is described as a decision to prove, not a race to close. Racers reusing the same token within `NODE_TOKEN_ROTATION_GRACE_MS` are each reissued their own sibling token instead of being rejected.
>>>>>>> core
