---
source: src/modules/account/tests/contract/lifecycle.contract.test.ts
source_sha256: 784051caa23c0424a51b8d3463831155f3675163476fac214d13f2ed144ccab1
context_sha256: 1f713e00c80aab8a498715e8e303f34d5406875b0a860ba1771e99658e70f502
generated_at: 2026-12-14T11:44:21.942152+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/contract/lifecycle.contract.test.ts

## Purpose
Contract tests for account-lifecycle endpoints not covered by `api.contract.test.ts`: scheduled deletion and restore, password-reset request, logging out everywhere, the breach check, and (per the header comment) the expired-token sweep. Success paths are driven end to end: the token each flow mails is read back from the mocked mail queue, so the response checked against the spec is what a real client would receive.

## Key elements
- **`jest.mock('@infrastructure/adapters/mailer')`**: keeps the real module but replaces `enqueueEmail` with a resolved mock. Tests inspect its calls instead of sending mail.
- **`queued(template)`**: polls with `eventually` until a mail of that template has been enqueued. It is needed because `POST /account/password/reset` responds before the mail is queued, so response time cannot reveal whether an address is registered.
- **`mailedToken(template)`**: takes the newest queued mail of a template, extracts `#token=…` from its `linkUrl` and URL-decodes it. It throws if no token is found.
- **`mailedGreeting(template)`**: returns the `greeting` of the newest queued mail of a template, or `''`.
- **`DELETE /account` and `POST /account/restore`**:
  - Deleting returns 202 and sets `deletedBy` to `'owner'`.
  - Restoring with the mailed `account.deletion-scheduled` token returns 204 and clears `deletedAt`.
  - An unknown token returns 422.
- **`POST /account/password/reset`**:
  - A known address returns 204 and mails a token.
  - An unknown address gets the same status, body (ignoring the instance field), `set-cookie` and `etag` as a known one, and nothing is queued.
  - A malformed email returns 422.
- **"the name in a mailed greeting"**:
  - A reset mail to a verified address includes the username in the greeting.
  - A reset mail to an unverified address gets `Hello!`.
  - The signup verification mail (`account.verify-request`) always gets `Hello!`.
- **`DELETE /account/sessions`**: returns 204 and leaves no session rows for the user.
- **`POST /account/password/check`**: returns 200 with `breached: true` for `password`, 200 for an unbreached candidate, and 422 for an empty one.

## Relationships
- `@tests/contract` is imported for its side effect. This presumably enables the spec-conformance checks on responses.
- `setupTestDb` (`tests/support/setup-test-db.ts`) provides the test database.
- `api` and `authenticateAs` (`tests/support/http.ts`) make HTTP requests and create a user with a bearer token.
- `eventually` (`tests/support/eventually.ts`) polls for the queued-mail conditions.
- `withoutInstance` (`tests/support/problem.ts`) strips the problem-body instance field before the known and unknown responses are compared.
- `createUser` and `userRepository` come from `src/modules/users/tests/factories.ts`. `userRepository` is used to read back the deletion state.
- `sessionRowsOf` (`src/modules/account/tests/factories.ts`) reads session rows.
- `src/infrastructure/adapters/mailer.ts` is the module whose `enqueueEmail` is mocked.

## Notes
- The no-enumeration test calls `eventually(() => false, 200)`. This deliberately waits out the full window so that "nothing queued" is a real result and not a race.
- The `RateLimit` headers are excluded from the known-versus-unknown comparison because they are counted per caller.
- Greeting tests encode a security rule: a user-chosen `username` must not appear in mail to an address nobody has verified.
- The header mentions an expired-token sweep, but no test for it appears in this file.
