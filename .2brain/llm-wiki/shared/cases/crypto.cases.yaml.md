---
source: shared/cases/crypto.cases.yaml
source_sha256: be02e0d800202438636bdbc377005c533e4d6ee7291cb8e480c1edd76a314d75
context_sha256: bff8d79029b4695bc5d5a70d41b6a29fc86437386af43bda0b14bc74bd9ecc9f
generated_at: 2026-12-19T10:47:31.724110+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/crypto.cases.yaml

## Purpose
Shared, language-neutral test vectors for the crypto and secrets layer. Each implementation ("twin") must reproduce the same pseudonyms, subkeys and key labels, and must open ciphertexts that were sealed by independent `node:crypto` code with a fixed IV. No twin proves itself against its own output. All keys and secrets are TEST-ONLY and public. The header points to `docs/understand/defences/http-and-caches.md`.

## Key elements
The top-level `cases:` list holds entries whose `kind` sets their shape:
- **`pseudonym`**: fields `root`, `purpose`, `value`, `digest`. The digest is HMAC-SHA256 under the HKDF subkey `pseudonym/v1/<purpose>`, as 64 hex characters. Purposes covered are `log`, `rate-limit` and `idempotency`, which give unrelated digests for the same value. A non-ASCII value (`Zoë ☃`) is hashed as UTF-8.
- **`subkey`**: fields `root`, `info`, `key`. HKDF-SHA256 with empty salt, 32 bytes out as hex. Covers `pseudonym/v1/log`, `pii`, `totp` and `webhook-secret`.
- **`key-label`**: fields `key`, `label`. The label is the first 16 hex characters of the HKDF subkey of the key with `info` `key-label`. Operators never write it.
- **`decrypt`**: fields `ring`, `purpose`, `aad`, `stored`, `expect`.
  - `stored` has the form `<label>:<iv>:<tag>:<ciphertext>` in hex, using AES-256-GCM.
  - `ring` lists keys newest first. The key is chosen by matching the label.
  - `purpose` is the HKDF `info`.
  - `expect` is either the plaintext or `reject`.

Decrypt cases cover these scenarios:
- Success: a pii phone number, a non-ASCII name (`Zoë Müller`), a totp secret and a webhook secret.
- Key lookup: a ring where the label is found by match rather than position.
- Rejections: wrong row `aad`, wrong purpose, a label missing from the ring, a `v1:` style label, a flipped ciphertext byte, and a truncated auth tag.

## Relationships
The neighbors (`authorization.cases.yaml`, `log-redaction.cases.yaml`, `rate-limit-keys.cases.yaml`) are sibling case files in `shared/cases/`. The `log` and `rate-limit` pseudonym purposes here correspond to the log-redaction and rate-limit-key domains. Nothing in this file references those files directly.

## Notes
- `aad` is an opaque input here. Each twin builds its own AAD labels (`<namespace>:<field path>:<owning id>`) from its own storage. A label in a case does not promise a real one, and ciphertext never moves between twins.
- All `decrypt` ciphertexts use fixed IVs, so they are valid only as test vectors.
- A truncated tag must be refused rather than accepted as a short tag.
