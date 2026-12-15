---
source: src/infrastructure/security/versioned-secret.ts
source_sha256: da842a3ecf5b8df28092bcb15841be5e9598ea45f1ae047192be235b6c329ec4
context_sha256: b5566d8c6a14b66d463f84e3d0db79e22b4757e84f8e76f3c25830e5f110516a
generated_at: 2026-12-14T11:17:07.862400+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/security/versioned-secret.ts

## Purpose
Implements AES-256-GCM encryption at rest with key versioning, so a key rotation can decrypt old rows with the key they were written under while new writes use the newest key. The crypto is written once and shared by the TOTP and webhook-secret wrappers (and the `pii` purpose), each with its own key ring.

## Key elements
- **`VersionedKey`**: `{ version, key }`. `version` is the key's fingerprint, and `key` is the secret the AES key is derived from.
- **`parseVersionedKeyRing(raw)`**: parses a comma-separated, newest-first env value (such as `NODE_TOTP_ENCRYPTION_KEY`) into `VersionedKey[]`. Empty entries are dropped, and a `name:` prefix on an entry is accepted and discarded. The label is derived from the key and never written.
- **`SecretPurpose`**: `'pii' | 'totp' | 'webhook-secret'`. It is used as the HKDF `info` label, so the rings derive unrelated keys even if an operator reuses one secret.
- **`SecretBinding`**: `{ purpose, aad }`. `aad` is the GCM associated data (e.g. `<collection>:phone:<user _id>`). A ciphertext copied to another row or field fails its auth tag.
- **`encryptVersionedSecret(plaintext, ring, binding)`**: always encrypts with `ring[0]` and a random 12-byte IV. It returns `<key-version>:<iv-hex>:<auth-tag-hex>:<ciphertext-hex>`.
- **`decryptVersionedSecret(stored, ring, binding, label)`**: finds the ring entry by the ciphertext's stamped version, so ring order doesn't matter. It throws `Unknown <label> key version: ...` if no entry matches, and throws on a malformed value or an auth-tag mismatch.
- **`keyVersionOf(stored)`**: returns the version prefix of a stored value, which a rotation job counts by.
- **`rewrapVersionedSecret(stored, ring, binding, label)`**: moves a value onto `ring[0]` under the same binding. If it is already on `ring[0]`, it returns the input unchanged, byte for byte, which makes re-encryption jobs idempotent. A corrupt row throws and stops the job.

## Relationships
- Imports `deriveSubkey` from `src/infrastructure/security/subkey.ts`. It is used both for the AES key (HKDF over the configured key with `purpose` as the label) and for the fingerprint (under the `'key-label'` label).
- Neighbors in the wiring, config and re-encryption areas (`src/modules/account/two-factor/totp.ts`, `src/modules/webhooks/secrets.ts`, `src/infrastructure/security/pii-encryption.ts`, `src/infrastructure/security/reencrypt.ts`, `src/modules/users/services/reencrypt.ts`, `src/modules/webhooks/config.ts`, `src/modules/account/session/config.ts`, `src/infrastructure/config/fields.ts`, and the reencrypt and destination integration tests) are tied to this file in the dependency graph. The file itself shows only the TOTP and webhook-secret wrapper use, which its header describes. It also says the ring shape mirrors a session config's `parseKeyRing`.

## Notes
- The version label is a 16-hex-character HKDF-derived fingerprint, not a plain hash of the key. Because it comes from the key, an operator can't reuse or swap labels.
- Decryption pins `authTagLength` to 16 bytes. Without this, Node would accept tags truncated to as few as 4 bytes.
- `aad` is authenticated but not stored. The caller must supply the identical `purpose` and `aad` on decrypt.
- `:` is safe as the field and prefix delimiter because base64 and hex output contain neither `:` nor `,`.
- Decrypt and rewrap fail hard when a key version has been dropped from the ring. Rotation should therefore keep old keys until all rows are rewrapped.
- Reference doc: `docs/understand/security.md#database-credential-and-key-rotation`.
