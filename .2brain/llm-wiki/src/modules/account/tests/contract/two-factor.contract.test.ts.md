---
source: src/modules/account/tests/contract/two-factor.contract.test.ts
source_sha256: 2ee03c52d3cf275860dfa3bfd92481364e431158c65fb63565af626ad0970c99
context_sha256: c5ecd6dafda4aae24339e3a7baa0472a546c2d9f5d2ec0d115f8f4c1d7467131
generated_at: 2026-12-14T11:46:10.082377+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/contract/two-factor.contract.test.ts

## Purpose
Contract tests for the account module's second-factor endpoints: the status read, disabling 2FA, removing one method, regenerating backup codes, and mailing a login code. Each success and refusal response is checked against the shape `openapi.yaml` publishes. The behaviour behind each endpoint is tested in `src/modules/account/tests/integration/two-factor.test.ts`.

## Key elements
- **`mockOutbox`**: an array that collects `{ template, data }` for every queued mail. `enqueueEmail` from `@infrastructure/adapters/mailer` is mocked to push into it, and the rest of the mailer module keeps its real implementation.
- **`beforeEach` hooks**: one sets `NODE_MAIL_TRANSPORT: 'outbox'`, because a mailed code is only offered where mail reaches a person (`mailDelivers`) and the default `log` drops it. The other empties `mockOutbox`.
- **`Session`**: an interface holding the stored `user` and its `bearer` (`Authorization` header value).
- **`verifiedSession()`**: creates a verified user (`ada@example.com`) and logs in. The email factor refuses an unverified address.
- **`carryOn(session)`**: re-mints a bearer with `amr: ['pwd', 'otp']` through `mintSession`. Arming or removing a factor revokes every session, and a bearer-holding client has to sign in again.
- **`armTotp(session)`**: runs TOTP setup and confirm, records the returned backup codes in `backupCodesOf`, calls `carryOn`, and returns the secret.
- **`backupCodesOf`**: a `Map` from TOTP secret to its backup codes. A second factor uses these as proof when it is set up.
- **`armEmail(session, proof?)`**: runs email setup and reads the code from the latest `account.two-factor-code` mail in `mockOutbox`. It then confirms with that code and calls `carryOn`.
- **`stopped()`**: arms TOTP, then sets `mfaTotalFailures: 100` on the user through `userRepository.updateMany`, which switches the factors off.
- **Test groups**:
  - `GET /account/2fa`: the status read.
  - Switched-off account: the status reports `factorsOff: true`, and a backup-code request returns 422 with `TWO_FACTOR_FACTORS_OFF`.
  - `POST /account/2fa/backup-codes`: 200 with a fresh set, and 422 for a wrong code.
  - `POST /account/2fa/methods/{method}/remove`: 200 when one of two factors is removed, and 404 for an unknown method (`carrier-pigeon`).
  - `POST /account/2fa/disable`: 200 and no methods left afterwards. The old `DELETE /account/2fa` returns 405 and `DELETE /account/2fa/methods/totp` returns 404.
  - `POST /account/login/2fa/send`: mails a code for a challenge issued by the password step, with `sentTo` masked as `a***a@example.com`. A forged challenge returns 401.
  - `POST /account/2fa/methods/{method}/send`: 200 for an armed method, 422 for an unarmed one, and 200 for a pending email enrolment on an account with TOTP armed. The last test back-dates `codeSentAt` by 60 seconds.
  - The final `describe` block, for `POST /account/2fa/methods/{method}/setup`, is cut off in the visible content.

## Relationships
- `tests/support/contract.ts` (imported as `@tests/contract`) is imported for its side effects. The visible content does not show how it validates responses.
- `tests/support/setup-test-db.ts` supplies `setupTestDb()` for the test database.
- `tests/support/environment.ts` supplies `setEnvironment`, which sets the mail transport.
- `tests/support/http.ts` supplies `api()` and `loginBearer()` for making requests and logging in.
- `tests/support/totp.ts` supplies `codeFor(secret, offset)` to generate TOTP codes.
- `src/modules/account/tests/factories.ts` supplies `mintSession`.
- `src/modules/users/tests/factories.ts` supplies `createUser`, `userRepository` and `PLAIN_PASSWORD`.
- `src/modules/users/repository.ts` is the repository behind `userRepository`.
- `src/modules/account/services/two-factor-lockout.ts` is the likely source of the `factorsOff` and `mfaTotalFailures` behaviour. The visible content does not import it.
- `tests/support/api.ts` is a graph neighbour, but the visible content does not show how it is used.

## Notes
- Code offsets passed to `codeFor` differ (`0` for confirming enrolment, `1` for later operations). The visible content does not say why, though a TOTP code probably cannot be reused within the same time step.
- Several tests assert only the status code. The response schema checking is presumably done by the contract support import, not by the test bodies.
