---
source: src/modules/users/tests/integration/erasure-held-jobs.test.ts
source_sha256: cfc513d9dc3a41a8e2a64991e71ad4a401e34145827365a237a840b77740f6a4
context_sha256: fbe83cd27ebf780f3450970e320635283da4d3cb5697311521b076b847ed6c1a
generated_at: 2026-12-19T12:24:02.209105+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/erasure-held-jobs.test.ts

## Purpose
Integration tests for the `jobs` step of the account-erasure cascade. A job held while the broker was down carries an email address rather than a user id, so a hard delete of a user must find those jobs by address (any status, anywhere in the payload) and remove them without touching other people's jobs.

## Key elements
- `setupTestDb()` is called at module level to prepare the test database.
- `mailTo(to, extra)` builds a `worker.email.send` payload with `request.to`, `templateName: 'welcome'` and empty `data`. `extra` overrides fields.
- `heldPayloads()` returns the plain `payload` of every row in `jobModel`.
- `hardDelete(id)` calls `userService.removeById(id, true, callerContextAs('admin'))`, which is the administrator hard delete.
- The `describe` block "erasing an account removes the jobs held for it" covers these cases:
  - Pending and dead jobs are removed whatever the casing of the address.
  - The address is found in `request.replyTo` and in free text inside template `data`. Free text is also matched after a newline or a tab (`it.each`).
  - The user's `pendingEmail` and `previousEmail` addresses are matched too.
  - Other people's jobs are kept, including look-alike addresses that only contain the erased one (`abob@example.com`, `bob@example.com.au`, `bob@example.company`). The test compares the remaining recipients as sorted lists.
  - A job with `request.attachments`, as queued by an older release, is removed.
  - If `userRepository.deleteOne` is mocked to reject once, the hard delete throws and the jobs and the user both remain.
  - A job parked dead through `parkJob(row, 'refused')` is removed.

## Relationships
- `src/infrastructure/persistence/job-store.ts` supplies `jobModel` (to inspect and edit rows), `holdJob` (to create held jobs) and `parkJob` (to mark a job dead as a worker would).
- `src/modules/users/services/index.ts` supplies `userService`, whose `removeById` runs the erasure cascade under test.
- `src/modules/users/repository.ts` supplies `userRepository`. The tests spy on `deleteOne` and use `findById`.
- `src/modules/users/model.ts` supplies `userModel`, which is used to set `previousEmail` directly.
- `src/modules/users/tests/factories.ts` supplies `createUser`.
- `tests/support/callers.ts` supplies `callerContextAs('admin')`.
- `tests/support/setup-test-db.ts` supplies `setupTestDb`.
- `src/infrastructure/surfaces/create-delete-controller.ts` does not appear in this file's imports. It is only a graph neighbour here.

## Notes
- `previousEmail` is set with a direct `userModel.updateOne`, not through the factory. A comment says the undo-link address is only written by a completed email change, so it cannot be set as an override.
- The rollback test relies on the real erasers running. Only the document delete, which comes after the jobs step, is made to fail. This checks that the jobs are kept when the delete fails.
- The first test forces a job to `dead` by updating the first row with `updateOne({}, ...)`.
