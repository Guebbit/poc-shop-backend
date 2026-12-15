---
source: src/modules/account/tests/integration/two-factor.test.ts
source_sha256: 26574666b5464bf003050364a6e834f0e2bcadc615a311a14b4c21d4ca77a2a7
context_sha256: 64309aacc387f64bcbcc956be50a57b2414bddf3c9c335b92752760515d38290
generated_at: 2026-12-14T11:56:29.047741+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/two-factor.test.ts

## Purpose
End-to-end integration suite for two-factor authentication. It enrolls a device (TOTP) factor and a delivered (email) factor, logs in through the two-step challenge, removes a factor, and disables the rest. It runs through the real Express app so routing, guards and serialization all execute. Per its header comment, the most important test is a bypass check near the end: a challenge token must not authenticate a request on its own.

## Key elements
- `mockOutbox` – array that collects every mail passed to the mocked `enqueueEmail`. It is the only way to read a delivered code, because the account stores only its HMAC. The `mock` prefix is required because `jest.mock` is hoisted.
- `jest.mock('@infrastructure/adapters/mailer')` – keeps the real module and replaces `enqueueEmail` so it pushes `{ template, data }` into `mockOutbox` instead of sending.
- `beforeEach` hooks – set `NODE_MAIL_TRANSPORT: 'outbox'` through `setEnvironment`, so mail counts as reaching a person, and clear `mockOutbox`.
- `mailedCode()` – returns the code from the latest `account.two-factor-code` mail. It throws if there is none.
- `mailsOf(template)` – filters the outbox by template.
- `authenticateVerified()` / `authenticateUnverified()` – create a user through `createUser`, log in over HTTP and return `{ user, bearer }`. The email factor requires a verified address. The suite calls these explicitly instead of relying on the `authenticateAs` default.
- `enrollTotp(bearer)` – calls TOTP setup, then confirm with a code from `codeFor(secret, 0)`. It calls `forgetSessionEpoch` and returns `{ secret, backupCodes }`.
- `enrollEmail(bearer, proof?)` – calls email setup, with an optional proof code when a factor is already armed. It then confirms with `mailedCode()`, calls `forgetSessionEpoch` and returns `{ backupCodes }`.
- `startLogin(email)` – runs only the password step of `POST /account/login`, which answers with a challenge instead of a token.
- `mintChallenge(userId)` – builds a fresh DB-backed login challenge directly through `buildLoginChallenge(user, ['pwd'])`, with no HTTP round trip. It loads the user with `userRepository.findByIdWithCredentials`.
- Test groups visible in the provided portion:
  - `status` – covers `GET /account/2fa`: nothing armed on a fresh account, email reported as un-enrollable with a reason when the address is unverified, and an armed method moving from `available` to `methods`. `backupCodesRemaining` is 10 after a method is armed.
  - `status while an enrollment is pending` – an unconfirmed setup is not listed as armed. An armed email stays armed when a replace is refused with 422 before the code is checked, so the backup code is not spent. An armed TOTP factor stays armed while a replace waits for its confirm.
  - `changing factors once one is armed` – the first factor needs no code. A second method or a replace without a code is refused with 422, and the armed factor stays armed.

## Relationships
- **HTTP and test harness** (`tests/support/http.ts`, `callers.ts`, `cookies.ts`, `environment.ts`): provide `api`, `authenticateAs`, `testCallerContext`, `setCookie` and `setEnvironment`. The header ties the real-app approach to the reasoning in `tests/support/http.ts`.
- **`@modules/users/tests/factories`**: supplies `createUser`, `userRepository`, `PLAIN_PASSWORD` and `REPLACEMENT_PASSWORD`. The `userRepository` it exports is used in `mintChallenge`. `src/modules/users/repository.ts` is a related neighbor.
- **`../factories`** (account test factories): supplies `plantToken`.
- **`@modules/account/services`** (`twoFactorService`) and **`services/two-factor-challenge`** (`buildLoginChallenge`): the service layer exercised or driven directly.
- **`@modules/account/two-factor`**: supplies `DELIVERED_CODE_MAX_ATTEMPTS`.
- **`@modules/account/session/config`**: supplies `getExpiryTime`.
- **`@modules/account/metrics`**: supplies `authTwoFactorSecretUnreadableTotal`, a metrics counter.
- **`@infrastructure/adapters/logger`**: supplies `logger`.
- **`@types`**: supplies `RememberTier`.
- **Other helpers**: `@tests/setup-test-db` (`setupTestDb()` is called at module level), `@tests/totp` (`codeFor`) and `@tests/session-epoch` (`forgetSessionEpoch`). `jose`'s `decodeJwt` is also imported.

## Notes
- The mailer is mocked and `NODE_MAIL_TRANSPORT` is set to `outbox`. The default `log` transport drops mailed codes, and a mailed code is offered only where mail reaches a person.
- `enrollTotp` and `enrollEmail` call `forgetSessionEpoch(bearer)` after confirming. The visible code does not say why.
- Several imports (`RememberTier`, `decodeJwt`, `setCookie`, `getExpiryTime`, `twoFactorService`, `testCallerContext`, `plantToken`, `logger`, `authTwoFactorSecretUnreadableTotal`, `DELIVERED_CODE_MAX_ATTEMPTS`, `REPLACEMENT_PASSWORD`, `authenticateAs`) are not used in the portion shown. They are presumably used by later tests.
