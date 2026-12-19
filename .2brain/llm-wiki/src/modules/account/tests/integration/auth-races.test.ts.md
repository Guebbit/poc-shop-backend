---
source: src/modules/account/tests/integration/auth-races.test.ts
source_sha256: 5902f76da559a9c3e074b6fe2bbf4fa790aac02e5a061cc3d2b8eec86828a7e8
context_sha256: c2df16fd27d87ea9389f462e460f571d8ea8c75008acebfd73a6f2affea8d4a1
generated_at: 2026-12-19T11:17:26.368628+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/auth-races.test.ts

## Purpose
Integration tests for concurrency on the account endpoints. Each test puts N requests in flight through the mounted app and asserts invariants (for example "one user exists"), not orderings (such as "the first request won"). It covers three cases:
- R1: concurrent signups for one address.
- R4: concurrent logins and session revocation.
- R5: refresh-token rotation, where the test shows that simultaneous refreshes are not treated as theft.

The header comment says the contention was measured at N=10 over 20 runs, so the tests do exercise real races.

## Key elements
- **`describe('R1 …')`**
  - Races `RACE_SIZE` signups for one email.
  - Asserts exactly one user exists.
  - Asserts one 201 and N-1 409s.
  - Asserts the surviving account can log in.
  - Asserts a serial duplicate signup still gets the friendly 409.
  - The 201/409 split depends on two guards: `unique: true` on `users_email` and the E11000 → 409 branch in `databaseErrorInterpreter`.
- **`describe('R4 …')`**
  - Races concurrent logins and asserts `RACE_SIZE` session rows exist, none lost.
  - Asserts the issued tokens are distinct.
  - Asserts that racing `DELETE /account/sessions` leaves zero rows.
- **`issueSession()`**
  - Creates a user and logs in.
  - Returns the user and the `__Host-session` cookie.
- **`startAttempt()`**
  - Hits `/account/oauth/fake` for the start.
  - Returns a thunk for the matching callback request, so callbacks can be built first and then overlapped.
- **OAuth describe**
  - Registers the fake provider in `beforeAll`.
  - Races callbacks for one identity.
  - Each response must be a 302 that is either a session or a `provider_error`/`account_exists` redirect.
  - Exactly one user must exist for the OAuth email.
  - A retry must log in.
- **`describe('R5 …')`**
  - Races `/account/refresh` with the same cookie.
  - Asserts every request gets a 200 and no 5xx.
  - Asserts each racer gets a distinct rotated cookie.
  - Asserts the first exchange of the shared token wins atomically and marks the original token superseded once.
  - The file shown here is truncated, so later R5 cases are not covered on this page.

## Relationships
- **Test infrastructure**
  - `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level.
  - `tests/support/race.ts`: provides `raceN`, `RACE_SIZE`, `countStatus` and `expectNoServerErrors`.
  - `tests/support/http.ts` (imported as `@tests/http`): provides `api()`.
  - `tests/support/callers.ts`: provides `testCallerContext`.
  - `tests/support/cookies.ts`: provides `cookieHeader` and `setCookie`, used for OAuth state cookies and session cookie checks.
  - `tests/support/rate-limit-harness.ts`: provides `withReloadedRateLimits`.
  - `tests/support/api.ts`: listed as a graph neighbor.
- **Fixtures**
  - `src/modules/users/tests/factories.ts`: provides `createUser`, `PLAIN_PASSWORD`, `REPLACEMENT_PASSWORD` and `userRepository`, used for seeding and `count`.
  - `src/modules/account/tests/factories.ts`: provides `plantToken`, `sessionHashesOf`, `sessionRowsOf` and `tokenTypesOf`, used to inspect session and token rows.
  - `src/modules/users/repository.ts`: the repository behind `userRepository`.
- **Account module**
  - `src/modules/account/services/index.ts`: `accountService`.
  - `src/modules/account/oauth/providers/index.ts`: `registerOAuthProvider('fake', …)` is registered with the fake provider.
  - `scenarios/support/doubles/account/oauth-fake.ts`: supplies `fakeOAuthProvider`.
- Several imports (`accountService`, `testCallerContext`, `REPLACEMENT_PASSWORD`, `withReloadedRateLimits`, `plantToken`, `tokenTypesOf`) are not used in the visible portion. They are probably used in the truncated remainder.

## Notes
- Assertions target invariants. Which request wins is left to mongod.
- `tests/support/race.ts` explains the reasons for `Promise.allSettled`, why `--runInBand` is irrelevant, and why 429 is asserted against.
- The header says the R1 index and the E11000 → 409 branch must both be present. The index alone turns the duplicate into a 500.
- R5 is a decision to prove, not a race to close. `supersede` in `src/modules/account/repository.ts` lets exactly one exchange win atomically. Any other exchange within `NODE_TOKEN_ROTATION_GRACE_MS` is reissued its own sibling token and not rejected.
- OAuth losers may legitimately end in `provider_error` (unique index) or `account_exists` (email match, which sign-in never links).
