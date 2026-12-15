---
source: src/modules/addresses/tests/integration/reencrypt.test.ts
source_sha256: b39db638d0047183668508bc4810356c04c462456117bf57138db8dfc49326c6
context_sha256: a01dc81e4b4cf5fcb22026f6a2c866d2f58bacad37dd9e2060c50fcc12c53d9c
generated_at: 2026-12-14T12:04:56.500981+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/tests/integration/reencrypt.test.ts

## Purpose
Integration test for the addresses module's `reencrypt` walk, which runs after a PII key rotation. It checks three behaviors. Address-book entries stamped with the old key's label move to the new key's label. A second run changes nothing. A dry run writes nothing. The test reads documents raw from the collection, below the repository's own decrypt, so it can inspect the stamped key version.

## Key elements
- `ROTATED_PII_KEY`: the string `'new-pii-key-material,test-pii-encryption-key'`. It simulates a mid-rotation deployment, with the new key first and the worker's test key behind it.
- `NEW_KEY` / `OLD_KEY`: the labels from `parseVersionedKeyRing(ROTATED_PII_KEY)`, in that order. The new key's label comes first and the old key's second.
- `ADDRESS`: a full address fixture (`fullName`, `street`, `city`, `zip`, `country`), so every encrypted field is rewritten.
- The single test `'moves the old label to the new key, changes nothing on a second run, and writes nothing on a dry run'`:
  1. Creates a user and an address via `addressService.create`.
  2. Runs under `withEnvironmentOverrides({ NODE_PII_ENCRYPTION_KEY: ROTATED_PII_KEY })`.
  3. **Dry run** (`reencrypt(true)`): `rewritten` is 0, `found['addressbooks.items.city']` equals `{ [OLD_KEY.version]: 1 }`, and the stored city is still stamped with the old version.
  4. **First real run** (`reencrypt(false)`): `rewritten` is 5, and the stored city now carries the new version.
  5. **Second run**: `rewritten` is 0 and the stored document is unchanged (`toEqual`).
  6. Finally, `addressService.list` still returns the original address (`toMatchObject(ADDRESS)`), now readable under the new key alone.
- `stored()`: a local helper that does a raw `addressBookModel.collection.findOne({ userId: user._id })`.

## Relationships
- `@infrastructure/security/versioned-secret`: supplies `parseVersionedKeyRing` (key labels) and `keyVersionOf` (reads the version stamp from a stored ciphertext string).
- `../../module` (`src/modules/addresses/module.ts`): the default export `addressesModule` is imported, and its `reencrypt(dryRun)` is the function under test.
- `../../model` (`src/modules/addresses/model.ts`): `addressBookModel` is imported, and its `.collection` is used for raw reads that bypass decryption.
- `../../service` (`src/modules/addresses/service.ts`): `addressService` is imported. `create` seeds data, and `list` verifies the data is readable after rewriting.
- `@modules/users/tests/factories`: `createUser` creates the owning user.
- `@tests/setup-test-db`: `setupTestDb()` is called at module load to prepare the test database.
- `@tests/environment`: `withEnvironmentOverrides` temporarily swaps the PII key environment variable.

## Notes
- The address is created before the key override, so it is encrypted under the worker's original test key (`OLD_KEY`). Only the reencrypt and read steps run with the rotated ring.
- The expected `rewritten` count of 5 matches the five fields in `ADDRESS`. The dry-run report only asserts the `city` entry, which has count 1.
