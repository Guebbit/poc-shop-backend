---
source: src/modules/account/tests/contract/reauth.contract.test.ts
source_sha256: 02fb3f8a4da5c2c24621ddd833d34cd7ae878cdf122e58a5d7a7ca827d1aba07
context_sha256: 3ace952a844c8eb95a1602c4baf3acd249bcf352bd8e88c263c0f1595314be39
generated_at: 2026-12-14T11:45:12.414195+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/contract/reauth.contract.test.ts

## Purpose
Contract tests for step-up re-authentication in the account module. They cover which reauth methods an account is offered, the mailed-code flow for accounts with no password, and the `amr` claim on the re-minted session. The password path's session behaviour (cookie tiers, the failed re-mint) is tested elsewhere, in `api.contract.test.ts`.

## Key elements
- **`mockOutbox`** and the `jest.mock` of `@infrastructure/adapters/mailer`: `enqueueEmail` is replaced so it records `{ template, data }` instead of sending. The rest of the mailer module stays real.
- **`mailedCode()`**: returns the `code` from the latest `account.reauth-code` mail in the outbox.
- **`sessionFor(amr, withPassword)`**: creates a user and mints a session with the given `amr`. With a password it uses `createUser`. Without one it uses `userRepository.create` with username `oauthonly`, which mimics an OAuth-created account. Returns `{ user, bearer, jwtCookie }`.
- **`reauthByEmail(bearer)`**: requests a code, then posts it to `/account/reauth`.
- **Setup and teardown**:
  - `setupTestDb()` sets up the test database.
  - `NODE_MAIL_TRANSPORT` is set to `outbox` before each test, so the mailed code is offered.
  - The outbox is cleared before each test.
  - Real timers are restored after each test.
  - `settleInlineExports()` runs, then `emptyFileSandbox`, after each test.
- **Test groups**:
  - `GET /account/reauth`: the methods offered are `['password']`, `['email']`, or `[]` (no password and no verified address).
  - `POST /account/reauth/methods/email/send`:
    - It mails a code and returns a masked `sentTo` (`o***h@example.com`); the code is 6 digits.
    - It returns 422 for an account with a password.
    - It returns 429 inside the cooldown, and only one mail is sent.
    - It returns 422 for an unknown method such as `sms`.
  - `POST /account/reauth with a mailed code`:
    - A dash-separated code is accepted.
    - The re-minted session claims only `['email']`.
    - A code is single-use.
    - A wrong code returns 422, not 401.
    - Five wrong guesses burn the code.
    - A code is refused when none was sent, or when the account has a password.
    - A stale passwordless session can reauth and then start `/account/export` (202).
    - A stale session gets 401 on `GET /account/export/file`.
    - A stale session can still read export status (200, `ready`).
  - `the step-up window`: begins with a test that sets `NODE_REAUTH_TIME_SENSITIVE=60` and checks the window is read per request. The rest of this group is not shown.

## Relationships
- `@kernel/config`: `reauthWindowSeconds('sensitive')` determines how far to advance the clock to make a session stale.
- `../../model` (`sessionModel`): imported by the test.
- `../factories` (`mintSession`): mints sessions with a chosen `amr`.
- `./support` (`bearerIn`, `claimedAmr`): `bearerIn` gets the bearer from a re-minted response, and `claimedAmr` reads the `amr` the new session claims.
- `@modules/users/tests/factories` and the users repository: `createUser`, `userRepository`, `PLAIN_PASSWORD`.
- `../../services/export`: `settleInlineExports` waits for background export builds. The export endpoints are used to check what a stale or fresh session may do.
- `@tests/*` helpers:
  - `setupTestDb`
  - `setEnvironment`
  - `api` and `bearerForCookie` (`@tests/http`)
  - `freezeDate` and `advanceDate` (`@tests/clock`)
  - `emptyFileSandbox`
  - the `@tests/contract` side-effect import

## Notes
- A mailed code is offered only where mail reaches a person (`mailDelivers`). The suite's default `log` transport drops it, which is why `outbox` is set explicitly.
- A successful reauth replaces the session. In the replay test the second request therefore uses `bearerIn(first)`, so the 422 comes from the spent code and not from a 401.
- Stale-session tests freeze the clock, advance it past `reauthWindowSeconds('sensitive') + 1` seconds, and rebuild a bearer from the original cookie.
