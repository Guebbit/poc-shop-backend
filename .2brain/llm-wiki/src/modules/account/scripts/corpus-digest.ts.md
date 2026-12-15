---
source: src/modules/account/scripts/corpus-digest.ts
source_sha256: 3cdda19e3c43db5331c3ef5211bfcdf0a433264c857479b1a37822dab133db03
context_sha256: 638ca9e7dca461e0c8e84eaff9628249de4738af22b47098cd562a55137b6a8c
generated_at: 2026-12-14T11:35:21.365513+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/scripts/corpus-digest.ts

## Purpose
Integrity check for a downloaded corpus. It refuses any bytes whose SHA-256 differs from a pinned digest, so a moved, truncated or tampered corpus is never filtered into the committed list. It lives in its own file because `refresh-breached-passwords.ts` runs on import. Keeping the check separate lets a test load it without a network or a database.

## Key elements
- `assertCorpusDigest(bytes, expected, label): void` is the only export.
  - It hashes `bytes` (a `Uint8Array`, the body exactly as received) with SHA-256 via `node:crypto`.
  - It compares the lowercase hex result to `expected`, which must also be lowercase hex.
  - On mismatch it throws an `Error`: `<label>: SHA-256 is <actual>, expected <expected>. Refusing the corpus.`
  - `label` names what was downloaded, and it appears only in the error message.

## Relationships
- `src/modules/account/scripts/refresh-breached-passwords.ts` is the script this check was split out of. The module docs say that script runs on import, which is why the check is separate.
- `src/modules/account/tests/unit/corpus-digest.test.ts` is the unit test for this file. It can import the module directly because the module has no network or database dependencies.

## Notes
- The comparison is a plain `!==` string comparison, so an `expected` digest in uppercase hex would always fail.
- The function returns nothing on success. The only signal of failure is the thrown error.
