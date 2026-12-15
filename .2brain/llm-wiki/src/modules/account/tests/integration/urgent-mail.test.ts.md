---
source: src/modules/account/tests/integration/urgent-mail.test.ts
source_sha256: e278bbfaedc6708198400a3332b7d7dcb03fe2297e023c0e9194ec0b95673089
context_sha256: 5d4c53d6a229a7b30c80911cd0d3d19eb3c15320b31312c27fb2473837aec9b1
generated_at: 2026-12-14T11:56:44.262653+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/urgent-mail.test.ts

## Purpose
Integration test that pins down which account mails are queued on the urgent queue and which stay on the ordinary one. The module doc names five urgent mails, all ones a person is waiting on at a screen: the verification link, the password-reset link, a two-factor code, the export-ready link (covered in `export.test.ts`, not here) and the account-deletion link. Every other mail, such as the undo notice and the restore confirmation, must stay ordinary so the urgent queue keeps its meaning.

## Key elements
- `mockOutbox`: in-memory array of every queued mail (`to`, `template`, `data`, `urgent`), newest last.
- `jest.mock('@infrastructure/adapters/mailer')`: keeps the real module but replaces `enqueueEmail`. The replacement records each call in `mockOutbox` and sets `urgent` to true only when `options.urgent === true`.
- `beforeEach`: sets `NODE_MAIL_TRANSPORT` to `outbox` and clears `mockOutbox`.
- `urgentOf(template)`: returns the `urgent` flag of the first mail with that template, or `undefined` if none was queued.
- `describe` "mails a person is waiting on go to the urgent queue" expects `true` for:
  - `account.verify-request`, sent by an email change.
  - `account.reset-request`, sent by a password reset. The test waits with `eventually` first.
  - `account.two-factor-code`, sent by email 2FA setup.
  - `account.deletion-scheduled`, sent by `DELETE /account`.
- `describe` "mails nobody is waiting on stay on the ordinary queue" expects `false` for:
  - `account.email-change-notice`, sent to the old address on an email change.
  - `account.restored`, sent by `POST /account/restore`.

## Relationships
- `@tests/http` (`tests/support/http.ts`): provides `api()` and `loginBearer()` for the HTTP calls and for authenticating as a user.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` prepares the test database.
- `@tests/environment` (`tests/support/environment.ts`): `setEnvironment` sets the mail transport.
- `@tests/eventually` (`tests/support/eventually.ts`): polls until the reset mail has been queued.
- `@modules/users/tests/factories` (`src/modules/users/tests/factories.ts`): `createUser`, `PLAIN_PASSWORD` and `userRepository`, which create users and give the login password.
- `@modules/account/tests/factories` (`src/modules/account/tests/factories.ts`): `mintSession` creates a bearer session with a given `amr` for the 2FA test.
- `src/modules/users/repository.ts` is reached through the `userRepository` export of the users factories. The test uses it to create a password-less user.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- The two-factor test uses a user with no password and a session with `amr: ['google']`, so arming 2FA needs no step-up. It refers to `code-delivery.contract.test.ts` for this setup.
- The reset test is the only one that waits with `eventually`. The other tests assert right after the request returns.
- The restore test reads the token from the hash fragment of `linkUrl` in the captured `account.deletion-scheduled` mail. It then clears `mockOutbox`, so `urgentOf('account.restored')` only sees mail queued by the restore call.
- The email-change tests both queue two mails. `account.verify-request` is urgent and `account.email-change-notice` is not.
