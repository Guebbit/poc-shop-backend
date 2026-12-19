---
source: src/modules/users/tests/integration/erasure-held-jobs.test.ts
source_sha256: cfc513d9dc3a41a8e2a64991e71ad4a401e34145827365a237a840b77740f6a4
context_sha256: fbe83cd27ebf780f3450970e320635283da4d3cb5697311521b076b847ed6c1a
<<<<<<< HEAD
generated_at: 2026-12-14T14:43:46.383485+00:00
=======
generated_at: 2026-12-19T06:24:55.912871+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/erasure-held-jobs.test.ts

## Purpose
<<<<<<< HEAD
Integration test suite for the `jobs` step of the account-erasure cascade. A job held while the broker was down carries an email address but no user id, so a hard delete of a user must find and remove those held jobs by address (any status, anywhere in the payload) without removing anyone else's jobs.

## Key elements
- `setupTestDb()` — called at module level to prepare the test database.
- `mailTo(to, extra?)` — builds a `worker.email.send` payload (`request.to`, `templateName: 'welcome'`, `data: {}`), with optional overrides merged in.
- `heldPayloads()` — reads every row from `jobModel` (lean) and returns just the `payload` values.
- `hardDelete(id)` — runs `userService.removeById(id, true, callerContextAs('admin'))`, i.e. the administrator hard delete.
- Test cases in `describe('erasing an account removes the jobs held for it')`:
  - Removes pending and dead jobs, regardless of address casing.
  - Matches the address in `request.replyTo` and in template `data` free text, including after a newline or tab (`it.each`).
  - Matches the user's `pendingEmail` and `previousEmail`.
  - Leaves other people's jobs alone, including look-alike addresses that merely contain the erased one (`abob@example.com`, `bob@example.com.au`, `bob@example.company`).
  - Removes a legacy job queued with `request.attachments`.
  - Keeps the jobs (and the user) if the document delete fails after the jobs step, by mocking a rejection once.
  - Removes a job parked dead through `parkJob`, not just one hand-edited to `dead`.

## Relationships
- `src/infrastructure/persistence/job-store.ts` — supplies `jobModel`, `holdJob` (to create held jobs) and `parkJob` (to mark a job dead as a worker would).
- `src/modules/users/services/index.ts` — exports the user service whose hard-delete operation is under test.
- `src/modules/users/repository.ts` — exports `userRepository`, whose delete is spied on to force a failure and whose `findById` confirms the user still exists afterward.
- `src/modules/users/model.ts` — `userModel` is used to set `previousEmail` directly.
- `src/modules/users/tests/factories.ts` — `createUser` creates users with chosen `email` / `pendingEmail`.
- `tests/support/callers.ts` — `callerContextAs('admin')` supplies the caller context.
- `tests/support/setup-test-db.ts` — `setupTestDb` provides the database lifecycle.
- `src/infrastructure/surfaces/create-delete-controller.ts` — listed as a neighbor but not referenced directly in this file.

## Notes
- `previousEmail` is set through `userModel.updateOne` rather than the factory because, per the inline comment, it is only written by a completed email change.
- In the failure test the real erasers run; only the final document delete is mocked, which verifies that job removal is not committed when the delete fails.
- Recipient comparison in the "other person's job" test uses `toSorted()`, so ordering is ignored.
=======
Integration test for the `jobs` step of the account-erasure cascade. A job held while the broker was down carries an email address rather than a user id. Hard-deleting a user must therefore find that user's held jobs by address, in any status and anywhere in the payload, and must leave other people's jobs alone.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `mailTo(to, extra?)`: builds a held email-job payload (`request.to`, `templateName: 'welcome'`, empty `data`). `extra` can override fields.
- `heldPayloads()`: reads every row from `jobModel` and returns the plain `payload` values.
- `hardDelete(id)`: runs `userService.removeById(id, true, callerContextAs('admin'))`, the administrator's hard delete.
- Test cases in `describe('erasing an account removes the jobs held for it')`:
  - Removes pending and dead jobs, whatever the casing of the address.
  - Finds the address in `request.replyTo` and in free-text template `data`, not only in `to`.
  - Finds the address a pending email change was waiting on (`pendingEmail`) and the one it replaced (`previousEmail`).
  - Keeps other people's jobs, including lookalike addresses that merely contain the erased one: `abob@example.com`, `bob@example.com.au`, `bob@example.company`.
  - Removes a job an older release queued with `request.attachments`.
  - Keeps the jobs when the delete fails after the jobs step. `userRepository.deleteOne` is mocked to reject once, the delete rejects, the job is still held, and the user still exists.
  - Finds the address in free text after a newline or a tab (`it.each`).
  - Removes a job parked dead by `parkJob(row, 'refused')`, not only one set by hand.

## Relationships
- `src/infrastructure/persistence/job-store.ts`: supplies `jobModel`, `holdJob` (creates held jobs) and `parkJob` (moves a job to dead).
- `src/modules/users/services/index.ts`: supplies `userService`. Its `removeById` is the entry point under test and runs the real erasers.
- `src/modules/users/repository.ts`: supplies `userRepository`. Its `deleteOne` is spied on to force a failure after the jobs step, and `findById` checks that the user survives.
- `src/modules/users/model.ts`: supplies `userModel`, used to set `previousEmail` directly.
- `src/modules/users/tests/factories.ts`: supplies `createUser`, which creates users with specific `email` and `pendingEmail` values.
- `tests/support/callers.ts`: supplies `callerContextAs('admin')`, the caller context.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`.
- `src/infrastructure/surfaces/create-delete-controller.ts` is listed as a graph neighbor, but this file does not import or call it directly.

## Notes
- `previousEmail` is set via a direct model update because only a completed email change writes it (per an inline comment).
- Since the order of results is not guaranteed, the "leaves another person's job" test compares sorted recipient lists.
- The failure test only exercises the rollback or ordering guarantee. The jobs step runs, but the jobs survive because the later document delete fails.
>>>>>>> core
