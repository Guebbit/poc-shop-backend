---
source: shared/cases/crypto.cases.yaml
source_sha256: be02e0d800202438636bdbc377005c533e4d6ee7291cb8e480c1edd76a314d75
context_sha256: cf4272aeef0c5ea917b8997318a174da2c79dd0242ad9f0c53a370a1848f7502
generated_at: 2026-12-14T10:35:46.600424+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/crypto.cases.yaml

## Purpose

Shared, language-neutral test vectors for the crypto and secrets layer. Each implementation ("twin") must reproduce or open the values here using its own code. Ciphertexts were sealed with a fixed IV by independent `node:crypto` code, so no twin validates itself against its own output. All keys and secrets are TEST-ONLY and public. Ciphertext never moves between twins; only the formats must match.

## Key elements

A top-level `cases:` list. Each case has a `name` and a `kind` that selects its shape:

- **`pseudonym`**: HMAC-SHA256 under the HKDF subkey `pseudonym/v1/<purpose>`. Inputs are `root`, `purpose` and `value`; the expected `digest` is 64 hex characters. Cases cover purposes `log`, `rate-limit` and `idempotency` (each gives a different digest for the same value), plus a non-ASCII value hashed as UTF-8.
- **`subkey`**: HKDF-SHA256 with empty salt, the given `info`, and 32 bytes out (hex `key`). Covers `pseudonym/v1/log`, `pii`, `totp` and `webhook-secret`.
- **`key-label`**: the label a key stamps on its ciphertext. It is the first 16 hex characters of the HKDF subkey of the key with `info` `key-label`. No operator writes it.
- **`decrypt`**: opens `<label>:<iv>:<tag>:<ciphertext>` (hex) with AES-256-GCM. The key is the HKDF subkey of the ring entry whose label matches, `info` is the `purpose`, and `aad` is bound. `ring` lists keys newest first. `expect` is either the plaintext or `reject`.

The decrypt cases cover:
- Successful opens for pii, totp and webhook-secret, and a non-ASCII plaintext (`Zoë Müller`).
- A ring that finds the key by label rather than by position.
- Rejections: wrong `aad` (a different row), wrong purpose, a label missing from the ring, a `v1:` label, a flipped ciphertext byte, and a truncated auth tag.

## Relationships

- `docs/understand/defences/disclosure.md` is a documentation neighbor in the dependency graph; the file's header does not reference it directly.
- `shared/cases/rate-limit-keys.cases.yaml` is a sibling case file in the same directory. Here, the `rate-limit` pseudonym case shows that the purpose yields a digest unrelated to the other purposes.

## Notes

- `aad` is an opaque input. Each twin builds its own AAD labels from its own storage (`<namespace>:<field path>:<owning id>`), so a case's `aad` doesn't promise anything about a real one.
- The `key-label` kind describes a derived fingerprint, not a written version, which is why a `v1:`-style label opens nothing.
- A truncated auth tag must be refused rather than accepted as a short tag.
