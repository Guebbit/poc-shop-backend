---
source: src/infrastructure/security/pii-encryption.ts
source_sha256: 70f3bf723e706c6fab126f71efc2a033202df69f5553fc2dffd5524a6c2fa0ac
context_sha256: b26b5d959732f651f4c7161b2c8e356cffd2d1778c236be3442e4a38830395fe
generated_at: 2026-12-14T11:16:32.427063+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/security/pii-encryption.ts

## Purpose
Field-level encryption for GDPR-flagged PII stored outside an account's own secrets, such as an address-book entry's fullName, street, city, zip, country and phone, and a user's own phone. It wraps the same AES-256-GCM primitive that the TOTP secret wrapper uses (`versioned-secret.ts`). It uses a different key, `NODE_PII_ENCRYPTION_KEY`, so rotating the PII key never affects the TOTP key. Rotation follows the same procedure as the TOTP and webhook key rings.

## Key elements
- `getPiiEncryptionKeyRing()` returns the `VersionedKey[]` ring from `piiConfig().NODE_PII_ENCRYPTION_KEY`.
- `piiBinding(aad)` returns a `SecretBinding` of `{ purpose: 'pii', aad }`. A re-encryption job needs this binding to rewrap a field.
- `encryptPii(plaintext, aad)` encrypts one PII field for storage using `encryptVersionedSecret` with the current key ring and the `pii` binding. It returns a string.
- `decryptPii(stored, aad, label)` decrypts one stored field using `decryptVersionedSecret`. `label` names the field in a version-mismatch error, for example `'address fullName'`.

## Relationships
- **`config.ts`**: supplies `piiConfig()`, the source of the key ring.
- **`versioned-secret.ts`**: supplies the encrypt and decrypt primitives and the `SecretBinding` and `VersionedKey` types. This file only fixes the key ring and the `purpose: 'pii'` binding.
- The neighbor files in `addresses`, `delivery`, `invoicing`, `orders` and `users` (their `pii.ts` files, the `reencrypt.ts` files under `addresses` and under each module's `services/` directory, the `orders` and `users` presenters, and the `orders` timeline and `users` update services) are the consumers. The file doesn't show how each one calls it. Re-encryption jobs are the evident users of `piiBinding` and `getPiiEncryptionKeyRing`.

## Notes
- **AAD binding:** `aad` ties a ciphertext to its location, for example `<collection>:phone:<user _id>`. Decryption needs the same `aad`, so a value moved to another row or field fails to decrypt.
- **Separate keys:** the PII key is separate from the TOTP key by design.
- **No caching:** the key ring is read from config on every call.
- **Env format:** the `NODE_PII_ENCRYPTION_KEY` wire format is documented under `parseVersionedKeyRing`.
- **Rotation docs:** see `docs/understand/security.md#database-credential-and-key-rotation`.
