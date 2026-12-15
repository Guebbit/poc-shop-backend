---
source: src/modules/users/tests/integration/profile-changed-announce.test.ts
source_sha256: 850330874b3056a19af972b415dd0d2b21a1e0405309bbf488bf13aac699e21b
context_sha256: c107bcca8194e266c47c6ec2c59bf59f5c8b08302ff7c7f2cc023a4fe8a5dbb6
generated_at: 2026-12-14T14:45:13.767559+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/profile-changed-announce.test.ts

## Purpose
Integration tests for the `user.profile_changed` outbox event, which backs the `user.updated` webhook. They check that the event is written in the same transaction as a real profile change, is absent for no-op saves, and never contains field values.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `changedRows()`: returns the plain (lean) `outboxEventModel` rows where `name` is `user.profile_changed`.
- `payloads()`: returns the `payload` of each of those rows, in order.
- `describe('user.profile_changed')` cases:
  - An admin edit via `userService.updateById` writes one event. Its payload is `changed: ['username', 'website']` and its `aggregateId` is the user's id.
  - The owner's edit via `accountUserService.updateOwnProfile` writes an event with `changed: ['phone']`.
  - Re-sending the same values writes no new event. The phone is stored under a random IV, so the stored text differs even though the number does not.
  - Clearing a phone that can no longer be read writes an event. The test seeds it with `encryptPii` and `phoneAad('another')`, which seals it for a different account.
  - Clearing a phone that was never set writes no event.
  - Changing only a preference (`locale`) writes no event.
  - An email-change confirmation (`applyEmailChange`) and its undo (`restorePreviousEmail`) each write an event with `changed: ['email']`. Both run inside `withTransaction`.
  - The serialized rows contain none of the new values: `secretname`, the phone number or the email.

## Relationships
- `@kernel/outbox`: provides `outboxEventModel`, which is queried to read the events.
- `@modules/users/services` (`userService`): `updateById` is called with `callerContextAs('admin')` from `tests/support/callers.ts`.
- `friends/account` (`accountUserService`): provides `updateOwnProfile`, `applyEmailChange` and `restorePreviousEmail`.
- `model` (`userModel`, `phoneAad`): `userModel` loads and mutates users directly. `phoneAad` builds the AAD for the unreadable-phone case.
- `pii-encryption` (`encryptPii`): seals the phone value for the unreadable-phone case.
- `infrastructure/runtime/database` (`withTransaction`): wraps the email-change calls in a transaction.
- `tests/factories` (`createUser`): creates the fixture users.
- `tests/support/setup-test-db.ts`: imported via the `@tests/setup-test-db` alias for DB setup.

## Notes
- Each test uses a distinct email and username, and assertions read the whole outbox. This suggests `setupTestDb()` isolates state between tests, but the file doesn't show how.
- The no-op test depends on the service comparing the decrypted phone value, not the stored ciphertext.
