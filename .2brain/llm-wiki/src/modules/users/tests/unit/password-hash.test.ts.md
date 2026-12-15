---
source: src/modules/users/tests/unit/password-hash.test.ts
source_sha256: dee90292638a6f0322e68de81479437b50d3390210fb046f8654a9c08bb8dd2a
context_sha256: 9020aeb169232c9cf4217696c1aaf09e13e1d4046338c2e71f3bb2cf361bd6a7
generated_at: 2026-12-14T14:48:11.412319+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/password-hash.test.ts

## Purpose
Unit tests for the `password-hash` module, which implements argon2id password hashing using `node:crypto`. The tests cover the properties the module's header comment lists: a hash/verify round trip, rejection of wrong passwords, no 72-byte limit (the bcrypt behaviour this replaced), a unique salt per hash, and refusal, rather than a throw, of stored values that are not argon2id strings.

## Key elements
- **`describe('hashPassword')`**
  - The output matches a PHC string: `$argon2id$v=19$m=19456,t=2,p=1$<22-char salt>$<43-char tag>`.
  - Hashing the same password twice concurrently gives different strings.
  - `hashPasswordSync` returns the same `$argon2id$v=19$m=19456,t=2,p=1$` shape. The test names this the "one import-time decoy".
- **`describe('verifyPassword')`**
  - Accepts the right password and refuses a wrong one.
  - Verifies a hash made by `hashPasswordSync`, the decoy included.
  - Two long passwords that share their first 72 bytes do not match each other, and neither matches the bare 72-byte prefix.
  - A multi-byte password (`pässwörd-日本語`) verifies, and a variant with one changed character is refused.
  - Cost is read from the stored hash. The test hand-builds a hash with `argon2Sync` at m=8192, t=1, p=1, standing in for a hash from an older version, and checks it still verifies.
  - `it.each` cases (a bcrypt hash, an empty string, an argon2i hash rather than argon2id, plaintext) each resolve to `false` without throwing.

## Relationships
- Imports `hashPassword`, `hashPasswordSync` and `verifyPassword` from `src/modules/users/password-hash.ts` (the module under test) and exercises all three.
- Imports `argon2Sync` and `randomBytes` from `node:crypto` directly, but only in the older-cost test, to build a hash independently of the module.

## Notes
- The older-cost test uses a dynamic `import('node:crypto')`. It base64-encodes the salt and tag and strips `=` padding to match the PHC format.
- `describe`, `it` and `expect` are used as globals (a Jest-style runner), with no import.
- The expected cost parameters (m=19456, t=2, p=1) are hard-coded in the regexes. Changing the module's cost constants will break those two tests.
