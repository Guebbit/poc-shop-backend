---
source: src/modules/zammad/tests/integration/personal-data.test.ts
source_sha256: 2b0bc3ff4fe44bd4d6340403a22744769343aacf054a8e2768e1d432c6ef0896
context_sha256: a02a76f0e25e6c5feef5b6e27f5e3a72626ce0656b9ff3d2008ac238e5b94843
generated_at: 2026-12-14T15:12:32.357178+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/personal-data.test.ts

## Purpose
Integration tests for how the Zammad module handles personal data. They check two things through the real service entry points. The account export lists what the module holds about a person. A hard user delete removes that data as part of the erasure transaction.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `useZammad()` (from `../harness`): returns an accessor for the Zammad stub of the running test case. It is bound to `zammad`.
- `jest.mock('@infrastructure/adapters/mailer')`: replaces `enqueueEmail` with a resolved mock.
- `pendingFrom(email, subjectId?)`: helper that makes the stub refuse all requests with 503. It then submits a task message through `taskService.submit` and calls `zammadService.settleHandovers()`. The message is left pending in the Zammad contact collection. Omitting `subjectId` makes it a guest message.
- `describe('the export section')`: tests `zammadService.collectPersonalData(personalDataSubjectOf(user))`:
  - It lists pending messages and the `customerId` for a verified user with an upserted customer.
  - An address-only (guest) message is not returned to an account whose email is unverified. The result is `{ pendingContacts: [], customers: [] }`.
  - A person with nothing gets that same empty shape, not an absent section.
- `describe('a hard delete')`: calls `userService.removeById(user.id, true, callerContextAs('admin'))` and checks:
  - The user's pending messages, customer mapping and profile-sync row are removed. Another user's data is untouched.
  - A guest message sent under the verified address is removed too.

## Relationships
- `src/modules/tasks` (`taskService`): submits the messages that become pending Zammad contacts.
- `src/modules/users` (`userService`, `personalDataSubjectOf`): `removeById` triggers the hard delete. `personalDataSubjectOf` builds the subject passed to the export. `src/modules/users/services/personal-data-subject.ts` is the likely source of that helper, though the test imports it from the module index.
- `src/modules/users/tests/factories.ts`: `createUser` creates users, with or without `verifiedAt`.
- `src/modules/zammad/services` (`zammadService`): the test calls its `collectPersonalData` and `settleHandovers`.
- `src/modules/zammad/model.ts`: `zammadContactModel`, `zammadCustomerModel` and `zammadProfileSyncModel`, queried directly to assert deletion.
- `src/modules/zammad/repository.ts`: `upsertCustomer` and `requestProfileSync` seed the data.
- `src/modules/zammad/tests/harness.ts`: supplies `useZammad`.
- `tests/support/setup-test-db.ts` and `tests/support/callers.ts`: supply `setupTestDb` and `callerContextAs`, imported through the `@tests/*` aliases.

## Notes
- Messages are made pending by having the stub return 503, not by direct inserts.
- Whether an address-only message counts as the account's data depends on the account having a verified address (`verifiedAt`).
