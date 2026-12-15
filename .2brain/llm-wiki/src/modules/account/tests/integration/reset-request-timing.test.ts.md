---
source: src/modules/account/tests/integration/reset-request-timing.test.ts
source_sha256: 4b4af5a590517c0db1694b52c879799dc52722a818822b3ba5b070be224676b4
context_sha256: 725787c56cd52d0b67ee393d64fa77be8355c06b14dfa66cdd6af98d85bf9f1e
generated_at: 2026-12-14T11:52:25.339581+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/reset-request-timing.test.ts

## Purpose
Integration test for `POST /account/password/reset`. It checks that the endpoint answers 204 right away, however slow the user lookup is. A response that waited on a token write or mail enqueue, which only a registered address triggers, would reveal which addresses are registered. The test also checks that a failure behind the response is logged rather than swallowed.

## Key elements
- `mockOutbox`: array that records the template name of every email the mocked `enqueueEmail` receives.
- `jest.mock('@infrastructure/adapters/mailer', ...)`: keeps the real mailer exports and replaces `enqueueEmail` with a stub that pushes `{ template }` to `mockOutbox`.
- `setupTestDb()`: sets up the test database.
- `beforeEach`: sets `NODE_MAIL_TRANSPORT` to `'outbox'` and clears `mockOutbox`.
- `afterEach`: calls `jest.restoreAllMocks()`.
- Test 1, slow repository, known user:
  - Creates a user and delays `accountUserService.findByEmail` by 600 ms, then delegates to the real lookup.
  - Expects 204 before the delay has elapsed (`released` is still `false`).
  - Uses `eventually` to wait until an `account.reset-request` mail is queued.
- Test 2, slow repository, unknown address:
  - Delays `findByEmail` by 600 ms, then resolves `undefined`.
  - Expects 204 before the delay elapses.
- Test 3, repository failure:
  - Makes `findByEmail` reject with `Error('database is gone')` and stubs `logger.error`.
  - Expects 204, then expects `logger.error` to be called with an object containing `message: 'A password reset request failed.'`.

## Relationships
- `tests/support/http.ts` provides `api()`, used to send the requests.
- `tests/support/setup-test-db.ts` provides `setupTestDb`.
- `tests/support/environment.ts` provides `setEnvironment`.
- `tests/support/eventually.ts` provides `eventually`, which polls for the asynchronous side effects: the queued mail and the logged error.
- `src/modules/users/tests/factories.ts` provides `createUser` for the registered-user case.
- `src/modules/users/friends/account.ts` provides `accountUserService`. Its `findByEmail` is spied on to inject delays and failures.
- `src/infrastructure/adapters/logger.ts` provides `logger`. Its `error` method is spied on to assert the failure is logged.

## Notes
- The timing checks depend on the 600 ms delay: a `released` flag that is still `false` when the response arrives shows the handler did not await the lookup.
- Only `enqueueEmail` is mocked in the mailer. The rest of the module is real.
