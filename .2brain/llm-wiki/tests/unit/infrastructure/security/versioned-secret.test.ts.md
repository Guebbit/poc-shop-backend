---
source: tests/unit/infrastructure/security/versioned-secret.test.ts
source_sha256: 7aa0823bcb536a8332e361712ef12dc405f12ae851212981773de017d9721b68
context_sha256: 84e43389972f110eea86b243654f23433922986ac3655b7fefd405607c9e514b
generated_at: 2026-12-14T16:31:12.645793+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/security/versioned-secret.test.ts

## Purpose
Unit tests for `src/infrastructure/security/versioned-secret.ts`, the AES-256-GCM, key-versioned encryption layer for secrets at rest. Per the header comment, per-module wrappers only test a round trip. The crypto, ring lookup and version-mismatch behaviour are tested once, here.

## Key elements
- **Fixtures**: `KEY` (`{ version: 'v1', key: 'test-key-material' }`), `RING` (a ring holding only `KEY`), and `BIND` (`{ purpose: 'pii', aad: 'tests:field:1' }`).
- **`encryptVersionedSecret` / `decryptVersionedSecret`** tests:
  - Round trip works, and the plaintext never appears in the ciphertext.
  - The ciphertext format is `version:iv:tag:data` (4 colon-separated parts, starting with `v1:`).
  - Each encryption uses a fresh IV, so the same plaintext gives different ciphertexts.
  - An unknown key version throws `Unknown <label> key version: <v>`.
  - A tampered body or tag throws `unable to authenticate data`.
  - A truncated auth tag is refused (`authentication tag length`).
  - Rotation: new writes use the first ring entry, old rows still decrypt against the entry they were written under, and a row whose key was dropped from the ring fails loudly.
- **`parseVersionedKeyRing`** tests:
  - An unset value gives an empty ring.
  - Each key's version is a 16-character hex fingerprint of the key. It is stable for the same key, differs between keys, and never contains a colon.
  - Keys are read newest first.
  - A written `name:` prefix is ignored, so `v2:new,v1:old` parses the same as `new,old`.
  - Two keys written with the same prefix no longer collide.
- **Binding tests** (they sit in the `parseVersionedKeyRing` block): a ciphertext fails to authenticate under a different `aad` or a different `purpose` (HKDF label).
- **`keyVersionOf` / `rewrapVersionedSecret`** tests:
  - `keyVersionOf` reads the stamped version.
  - Rewrap moves a value onto the newest key with the same plaintext and binding.
  - A value already on the newest key is returned byte for byte unchanged.
  - A wrong binding is refused rather than re-encrypted.

## Relationships
Tests only the public API of `src/infrastructure/security/versioned-secret.ts`, imported via the `@infrastructure/security/versioned-secret` alias. That includes the `SecretBinding` and `VersionedKey` types. Nothing is mocked.

## Notes
- The 4th argument to decrypt and rewrap (`'test'`, `'widget'`, `'TOTP'`) is a label that appears in error messages, as in `Unknown widget key version`.
- The tamper test flips a character near the end of the data segment. It asserts Node's GCM error text, `unable to authenticate data`.
- The test titled "opens the rows of two keys the operator wrote with the same prefix" shows that the ring's version labels come from key fingerprints, not from the written prefix.
