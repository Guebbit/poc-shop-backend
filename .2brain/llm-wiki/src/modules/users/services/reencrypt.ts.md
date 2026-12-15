---
source: src/modules/users/services/reencrypt.ts
source_sha256: 382fc5c132437590681eed437f3996f1230f207b710cda2951204b74bbab19c4
context_sha256: eef37aa41ec0e2e5139c641a84b63bf4d71b55f4306bfdd4e171864c02d7593d
generated_at: 2026-12-14T14:41:06.519531+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/reencrypt.ts

## Purpose
Provides the `users` collection's part of key rotation: it re-encrypts the stored encrypted fields (the phone and the 2FA secrets) onto the newest key of their ring. It is run by the ops script `reencrypt` and delegates the actual work to `userRepository.reencrypt`. This file only says which documents to select and which fields to walk.

## Key elements
- **`reencryptUserPhones(dryRun = false)`**: re-encrypts every user's `phone` onto the newest PII key. It selects users where `phone` exists and uses the PII key ring from `getPiiEncryptionKeyRing()`. Each field is bound with `piiBinding(phoneAad(String(user._id)))` and labelled `users.phone`.
- **`TwoFactorSecretRing`** (interface): what the owner of a 2FA secret ring passes in.
  - `ring`: the ring the secrets are written under.
  - `bindingOf(methodId)`: returns the `SecretBinding` for a method entry's `_id`.
- **`reencryptTwoFactorSecrets(secrets, dryRun = false)`**: re-encrypts every `twoFactorMethods.<index>.secret` and the `pendingAuthenticator.secret` (a replace waiting to be armed). It uses the ring and binding rule from `secrets`. It selects users that have either field, and it adds `+twoFactorMethods +pendingAuthenticator` to the query because those fields are hidden by default (`select: false`).
- Both functions take `dryRun`, which counts what a real run would move and writes nothing. Both return whatever `userRepository.reencrypt` returns.

## Relationships
- **`src/infrastructure/security/reencrypt.ts`**: supplies the `EncryptedField` type (`path`, `stored`, `binding`, `label`) that the `fieldsOf` callbacks return. It is the generic re-encryption machinery this module plugs into.
- **`src/infrastructure/security/pii-encryption.ts`**: supplies `getPiiEncryptionKeyRing` and `piiBinding` for the phone.
- **`src/infrastructure/security/versioned-secret.ts`**: supplies the `SecretBinding` and `VersionedKey` types used in `TwoFactorSecretRing`.
- **`src/modules/users/model.ts`**: supplies `phoneAad` and the `UserDocument` type.
- **`src/modules/users/repository.ts`**: supplies `userRepository`, whose `reencrypt` method does the work.
- **`src/modules/users/friends/account.ts`**: owns the 2FA secret ring. According to the module doc, it passes the ring and binding in, so this file never imports it.

## Notes
- **No import of `account`**: the 2FA functions take their ring and binding as the `secrets` parameter, so this module stays independent of `account`.
- **Binding by `_id`**: phones are bound to the user's `_id` and 2FA secrets to the method's `_id`, both stringified.
- **Path format**: array entries are addressed by index (`twoFactorMethods.0.secret`), so the path depends on the array position at read time.
