---
source: src/modules/account/tests/integration/resend-budget.test.ts
source_sha256: 0fb36aad18f8b1b45625b858ba4ed5e7dccfccbe55a46db881d3adb7914150be
context_sha256: a210a4338726821e33104707d7086f0afb09288598b4dac65fe2e84b0d25e733
generated_at: 2026-12-14T11:52:18.397339+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/resend-budget.test.ts

## Purpose
Integration test that checks the signed-in credential rate-limit budget is spent only by wrong passwords on `/reauth` and `/password`. A refused email-verification resend (cooldown, HTTP 429) takes no secret, so it must not spend that budget. The test goes through the real app and reads each budget's remaining count from the `RateLimit` response header.

## Key elements
- `setupTestDb()`: called at module load to set up the test database.
- `signedInRemaining(response)`: parses the `RateLimit` header with the regex `"credentials-signed-in";r=(\d+)` and returns the remaining count as a number. It throws an `Error` if the header has no signed-in budget.
- `describe('a refused resend and the signed-in credential budget')` has one test, `leaves the budget /reauth spends untouched`:
  1. Creates an `'unverified'` user and logs in via `POST /account/login` to get a bearer token.
  2. Sends a wrong-password `POST /account/reauth` and records the remaining budget (`before`).
  3. Calls `POST /account/email-verification/resend` twice. The first returns 200 and the second returns 429.
  4. Sends another wrong `/reauth` and records the budget (`after`).
  5. Asserts that the refused resend's `ratelimit` header does not contain `credentials-signed-in`, and that `after === before - 1`. The only drop is the second wrong `/reauth`, so the refused resend cost nothing.

## Relationships
- `@modules/users/tests/factories` (`src/modules/users/tests/factories.ts`): supplies `createUser` (used with the `'unverified'` state) and `PLAIN_PASSWORD` for the login.
- `@tests/http` (`tests/support/http.ts`): supplies `api()`, the HTTP client used for all requests. The graph lists `tests/support/api.ts` as a neighbor, but this file does not import it.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): supplies `setupTestDb`, which prepares the database for the test.

## Notes
- The test depends on the header format. If the budget name `credentials-signed-in` or the `r=` syntax changes, `signedInRemaining` throws.
- The `/password` endpoint is named in the header comment, but only `/reauth` is exercised.
