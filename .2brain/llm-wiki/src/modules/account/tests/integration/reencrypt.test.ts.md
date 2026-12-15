---
source: src/modules/account/tests/integration/reencrypt.test.ts
source_sha256: e2af4da493d7730d65c99c8b9c291fd18bfc17ab8a70fcef755bafcfffa490a3
context_sha256: 345894e97753c418a35a435a2436b3bf6e633d3314d2d19f1fc21b428e764564
generated_at: 2026-12-14T11:52:12.426617+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/reencrypt.test.ts

## Purpose
Integration tests for the account module's `reencrypt` walk, which runs after a TOTP key rotation. They check two things. A secret still stamped with the old key's label is rewritten under the new key's label. It still decrypts under its method id after the rewrite. The tests also cover dry-run behavior. The stored value is the ciphertext itself, so its key version is read directly from the stored document.

## Key elements
- `ROTATED_TOTP_KEY` is a two-entry key ring, `'new-totp-key-material,test-totp-encryption-key'`. The new key is in front and the worker's own test key is behind. It simulates a deployment mid-rotation.
- `NEW_KEY` is the first entry from `parseVersionedKeyRing(ROTATED_TOTP_KEY)`. Its `.version` is the label the tests expect on rewritten secrets.
- `userWithBothSecrets()` creates a user with an enrolled TOTP method. It then sets a `pendingAuthenticator` through `userRepository.updateMany`. Both secrets are encrypted with `encryptTotpSecret`, using their own ids as the context.
- Tests in `describe('account reencrypt')`:
  - **Enrolled secret:** with the rotated ring, `reencrypt(false)` rewrites 1 secret. Its `keyVersionOf` equals `NEW_KEY.version`, and it still decrypts with the method id.
  - **Pending authenticator secret:** this has the same expectations. The decrypt context is the pending id.
  - **Dry run, readable ring:** `reencrypt(true)` reports `unreadable: []` and `rewritten: 0`. The stored secrets are unchanged.
  - **Dry run, wrong ring:** with `NODE_TOTP_ENCRYPTION_KEY` set to `'some-other-key-material'`, the report lists exactly two unreadable entries. They are `users.twoFactorMethods.secret` and `users.pendingAuthenticator.secret`, each with the user's `documentId`. `found['users.twoFactorMethods.secret']` is `{ unknown: 1 }`. The serialized report never contains the ciphertext. `rewritten` is 0.

## Relationships
- `setupTestDb` (`tests/support/setup-test-db.ts`) is called at module level to set up the test database.
- `withEnvironmentOverrides` (`tests/support/environment.ts`) temporarily overrides `NODE_TOTP_ENCRYPTION_KEY` while `reencrypt` runs.
- `createUser` and `userRepository` come from `src/modules/users/tests/factories.ts`. They seed users and read them back with `findByIdWithCredentials`. `src/modules/users/repository.ts` is the users repository module behind `userRepository`.
- The default export of `src/modules/account/module.ts` is imported as `accountModule`. Its `reencrypt(dryRun)` method is the code under test.
- `encryptTotpSecret` and `decryptTotpSecret` from `src/modules/account/two-factor/totp.ts` create the fixture ciphertexts and verify the results.
- `keyVersionOf` and `parseVersionedKeyRing` from `src/infrastructure/security/versioned-secret.ts` read and derive the key version labels.

## Notes
- The tests that use the rotated ring run `reencrypt(false)` inside `withEnvironmentOverrides`. Each secret is encrypted before the override applies, so it carries the old key's label.
- The first dry-run test runs without an override, so it uses the worker's default test ring.
- The report holds only the field name and document id for unreadable secrets, never the secret value. The last test asserts this.
- The first two tests build their fixtures inline rather than through `userWithBothSecrets()`, so each test checks one secret in isolation.
