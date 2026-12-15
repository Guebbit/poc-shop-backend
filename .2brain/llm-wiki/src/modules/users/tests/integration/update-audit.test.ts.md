---
source: src/modules/users/tests/integration/update-audit.test.ts
source_sha256: c02282e6d2b3b9393370c4ec4b369b6af2cb3773252018c3fb6fd5dede3dee1e
context_sha256: 3626a462a0ec8b879144e69339dbebffcfba27a7981c8cf11d90df0cb29ee456
generated_at: 2026-12-14T14:47:21.964254+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/update-audit.test.ts

## Purpose
Integration test for the audit row that `userService.updateById` writes as `ADMIN_USER_UPDATED` when an admin edits a user. It pins a privacy rule: preferences (e.g. `locale`) are recorded by value, while personal identifying fields (e.g. `username`, `phone`) are recorded by name only. The audit collection is never scrubbed on erasure, so phone numbers and emails must not be copied into it.

## Key elements
- `jest.mock('@infrastructure/observability/audit', ...)`: replaces the whole audit port with `auditPortMock()` from `@tests/ports`, rather than spying on it.
- `setupTestDb()`: sets up the test database for the suite.
- `afterEach(() => jest.restoreAllMocks())`: restores mocks between tests.
- `metadataOf(spy, action)`: helper that returns the `metadata` of the first `emitAuditEvent` call matching the given `action`.
- Test "records the locale by value and the personal fields by name": updates a user with `username`, `locale: 'it'` and `phone`. It expects `{ changes: { locale: { from: 'en', to: 'it' } }, changedFields: ['username', 'phone'] }`.
- Test "writes nothing for a value sent unchanged, or a phone cleared that was never set": sends `username` unchanged and `phone: null`. It expects empty metadata (`{}`).

## Relationships
- `src/infrastructure/observability/audit.ts`: its `emitAuditEvent` is mocked and observed to capture the emitted audit entries.
- `src/modules/users/audit.ts`: supplies `usersAuditActions`, whose `ADMIN_USER_UPDATED` entry is the action the tests look for.
- `src/modules/users/services/index.ts`: supplies `userService`, whose `updateById` is the code under test.
- `src/modules/users/tests/factories.ts`: `createUser` creates the fixture users.
- `tests/support/callers.ts`: `callerContextAs('admin')` builds the admin caller context.
- `tests/support/ports.ts`: provides `auditPortMock` and `observePort`, which returns the spy.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.

## Notes
- The audit port is mocked wholesale. The inline comment refers to `tests/support/ports.ts` for why it is replaced rather than spied on.
- Changes are expected to be omitted when nothing differs: an unchanged value, or clearing a phone that was never set, produces `{}` rather than an empty `changes` or `changedFields`.
- The first test's expectations imply that `changedFields` lists the changed personal fields by name only, with no `from`/`to` values.
