---
source: src/modules/account/tests/integration/delete-account.test.ts
source_sha256: 654d6a3570143788e774cf0424e8cba344d493d2f784357f3ee4136f8027f71a
context_sha256: eaf037dbb85cfed282a0e5f6b08efa2ee0e5c7fa2da1926d4cd99abf8582af3b
generated_at: 2026-12-14T11:47:28.669491+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/delete-account.test.ts

## Purpose
HTTP-level integration tests for self-service account deletion with a grace period. They cover `DELETE /account` (locks the account immediately and answers 202) and `POST /account/restore` (spends the mailed restore link during the grace). The tests assert the status codes a real caller receives. Only the mailer is mocked. Audit and analytics rows, mail copy and the purge itself are tested in other suites.

## Key elements
- `mockOutbox`: array that collects `{ template, data }` for every email the app queues. It has the `mock` prefix because `jest.mock` is hoisted and can only close over identifiers with that prefix.
- `jest.mock('@infrastructure/adapters/mailer')`: keeps the real module and replaces `enqueueEmail` with a function that pushes to `mockOutbox`.
- `setupTestDb()` and a `beforeEach` that empties `mockOutbox`.
- `authenticate(email?)`: creates a verified user, logs in through `POST /account/login`, and returns `{ user, bearer, cookie }`. The cookie is the `__Host-session` refresh cookie.
- `mailedRestoreToken()`: finds the `account.deletion-scheduled` mail and reads the `token` from the hash fragment of its `linkUrl`.
- `scheduled(email?)`: authenticates, calls `DELETE /account`, and returns `{ user, token }` with the mailed token.
- `describe('DELETE /account')` checks that:
  - It answers 202 with `requestedAt` and `purgeAt`. `purgeAt` must equal `deletionPurgeAt(requestedAt)`. The stored user has `deletedBy: 'owner'` and a matching `purgeAt`. Exactly one `account.deletion-scheduled` mail is queued.
  - It sets a `__Host-session` cookie header. Afterwards `GET /account` and `POST /account/refresh` both return 401. A later login returns `deletionPending: true` and sets no session cookie.
  - It purges pending tokens, such as a planted `password` token, and leaves only an `ACCOUNT_RESTORE_TOKEN_TYPE` token.
  - A session past the `critical` window gets 401 `REAUTH_REQUIRED`, with no mail sent and no lock applied. The stale bearer comes from `staleBearerFor(user, 'critical')`.
- `describe('POST /account/restore')` checks that:
  - A valid token gives 204, sets no cookies, clears `deletedAt` and `purgeAt`, and queues an `account.restored` mail. Login then works again with a 200.
  - Reusing the same link gives 422.
  - An unknown token and an expired token both give 422, and the bodies are identical once the instance is stripped with `withoutInstance`.
  - If `purgeAt` has already passed, restore gives 422 and the account stays locked (`deletedBy` is still `'owner'`), even with a live link.

## Relationships
- `src/modules/account/config.ts`: supplies `deletionPurgeAt`, used to compute the expected `purgeAt`.
- `src/modules/account/services/index.ts`: supplies `ACCOUNT_RESTORE_TOKEN_TYPE`, used to check the remaining token type and to plant an expired restore token.
- `src/modules/account/tests/factories.ts`: supplies `plantToken` and `tokenTypesOf`, which seed and inspect stored tokens.
- `src/modules/users/tests/factories.ts`: supplies `createUser`, `PLAIN_PASSWORD` and `userRepository`, which the tests use to create users and read or update them directly. This also covers the `src/modules/users/repository.ts` repository behind those factories.
- `tests/support/*`: `api`/`staleBearerFor` (`@tests/http`), `cookieHeader`/`setCookie` (`@tests/cookies`), `withoutInstance` (`@tests/problem`) and `setupTestDb` (`@tests/setup-test-db`). The `tests/support/api.ts` neighbour is not imported directly here.

## Notes
- The mail assertions depend on the hoisted `jest.mock` of the mailer. Tests that care about mail only call `mockOutbox.length = 0` after setup, as in `POST /account/restore`'s first test.
- Writing a past `purgeAt` straight through `userRepository.updateMany` simulates an expired grace without waiting.
- The nested `describe` for stale sessions has an `afterEach` that calls `jest.useRealTimers()`.
