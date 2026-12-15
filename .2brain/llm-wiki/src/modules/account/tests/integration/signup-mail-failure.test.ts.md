---
source: src/modules/account/tests/integration/signup-mail-failure.test.ts
source_sha256: 64361123c40355b9859111d6276574c017360730c0b2120832c66a9e58a4b62b
context_sha256: fff08f8f60666fde90b4a0213f170aaf9befa29db3e948c709c9494939e4b406
generated_at: 2026-12-14T11:55:07.755213+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/signup-mail-failure.test.ts

## Purpose
Integration test that checks signup still returns 201 when the verification email can't be queued. It also checks that the failure is logged with the new account's id, since the log is the only place the lost mail is reported.

## Key elements
- `lostMailLines(spy)`: takes a `logger.error` spy and returns the logged payloads whose `message` is `'Signup verification email could not be queued.'`. Other error lines are ignored.
- The single test, `POST /account/signup when the verification mail cannot be queued`:
  - Mocks `accountService.sendVerificationEmail` to reject with `Error('token store down')`.
  - Stubs `logger.error` with a spy.
  - Posts a valid signup body (`email`, `username`, `password`, `passwordConfirm`, `termsAccepted`) to `/account/signup`.
  - Waits with `eventually` until a lost-mail line has been logged.
  - Asserts status 201.
  - Looks up the created user by email and asserts that exactly one lost-mail line was logged. That line must be `{ message, userId: created?.id, error: queueFailure }`, compared with `toStrictEqual`.
- `afterEach(() => jest.restoreAllMocks())` undoes the spies after each test.

## Relationships
- `tests/support/api.ts`: the `api()` helper sends the HTTP request. It is imported through the `@tests/http` alias, so the match to `api.ts`/`http.ts` is inferred from the graph, not stated in the file.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to prepare the test database.
- `tests/support/eventually.ts`: `eventually` polls until the asynchronous log line appears.
- `src/modules/account/services/index.ts`: supplies `accountService`, whose `sendVerificationEmail` is mocked to fail.
- `src/infrastructure/adapters/logger.ts`: supplies `logger`, whose `error` is spied on.
- `src/modules/users/tests/factories.ts`: supplies `PLAIN_PASSWORD` and `userRepository`.
- `userRepository` is used to find the created user. It likely corresponds to the repository in `src/modules/users/repository.ts`.

## Notes
- The mail is sent fire-and-forget, so the test must wait (`eventually`) for the rejection to reach the handler before asserting on the log.
- The logger spy also receives unrelated `error` calls, such as rate-limit set-up warnings. The test filters them out through `lostMailLines` and asserts on the filtered list, not on all calls.
