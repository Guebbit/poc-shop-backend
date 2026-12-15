---
source: src/modules/users/tests/integration/reencrypt.test.ts
source_sha256: 2863868ec6d61ec2c9904df7f324ef39d74c17707dfe08aeecfe9fdd78fe08ac
context_sha256: 785ad4a1c138ff9cd909dc6c9fd5100e1f0c18e1a68c27be0000e80e5c25fe2f
generated_at: 2026-12-14T14:45:42.145038+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/reencrypt.test.ts

## Purpose
Integration tests for the users module's `reencrypt` walk, which runs after a PII key rotation. A phone still stamped with the old key's label should be rewritten under the new key's label. The tests read documents raw from the collection, below the repository's own decrypt, so they can inspect the stamped key version.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `ROTATED_PII_KEY`: a comma-separated key ring, `'new-pii-key-material,test-pii-encryption-key'`. It represents a deployment mid-rotation, with the new key in front and the worker's own test key behind.
- `NEW_KEY`: the first entry from `parseVersionedKeyRing(ROTATED_PII_KEY)`. It supplies the expected `version` label.
- Test `moves a phone to the new key`:
  - Creates a user and sets a phone through `userService.updateById` as an admin caller.
  - Overrides `NODE_PII_ENCRYPTION_KEY` with the rotated ring and runs `usersModule.reencrypt(false)`.
  - Expects `report.rewritten` to be 1.
  - Expects `keyVersionOf` on the raw stored phone to equal `NEW_KEY.version`.
- Test `on a dry run, lists a phone the ring cannot open by account, and writes nothing`:
  - Sets a phone and snapshots the raw document.
  - Runs `reencrypt(true)` with the normal key and expects `unreadable` to be empty.
  - Runs `reencrypt(true)` under an unrelated key (`'some-other-key-material'`). It expects `unreadable` to equal `[{ field: 'users.phone', documentId: user.id }]` and `rewritten` to be 0.
  - Expects the stored phone to be unchanged afterwards.

## Relationships
- `@infrastructure/security/versioned-secret`: supplies `parseVersionedKeyRing` and `keyVersionOf` for computing and checking key labels.
- `../../module` (`usersModule`): the unit under test, via `reencrypt(dryRun)`.
- `../../model` (`userModel`): its `collection` is used to read the raw stored document with `findOne`.
- `../../services` (`userService`): `updateById` writes the phone through the normal path.
- `../factories` (`createUser`): creates the test users.
- `@tests/setup-test-db`, `@tests/callers` (`callerContextAs`), `@tests/environment` (`withEnvironmentOverrides`): the shared test DB setup, caller context, and environment override helpers.

## Notes
- The key rotation is simulated by overriding `NODE_PII_ENCRYPTION_KEY` for the duration of the callback only.
- The dry-run test asserts that unreadable values are reported by `field` and `documentId`, not by their contents.
