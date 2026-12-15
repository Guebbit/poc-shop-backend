---
source: tests/unit/infrastructure/security/subkey.test.ts
source_sha256: fb14f654db68c51b6b82ed52c1db147a3110e0ff3e45ee84fa62100f6c6c246a
context_sha256: efe6231365fa4cc1b8145eb5319861fad9367c2c7f3b3f7c6ae12a866a625806
generated_at: 2026-12-14T16:31:05.206972+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/security/subkey.test.ts

## Purpose
Unit tests for `deriveSubkey`, which is described in the file's doc comment as HKDF-SHA256 with an empty salt and a 32-byte output, cached per root and info. The suite checks correctness against a standard RFC 5869 test vector and checks the key-separation, caching and key-shape properties.

## Key elements
- **RFC 5869 Appendix A.3 test** — uses a root of 22 `\v` (0x0b) characters and an empty info string. It expects the first 32 bytes of the OKM, as hex, to equal `8da4e775…738d2d`. Because the vector is an external standard, a wrong argument order or digest can't pass by agreeing with itself.
- **Purpose separation** — the same root with infos `purpose/a` and `purpose/b` must yield different exported keys.
- **Root separation** — the same info under roots `root-a` and `root-b` must yield different exported keys.
- **Caching** — two calls with identical inputs must return the same instance (`toBe`).
- **Shape** — the result has `type === 'secret'` and `symmetricKeySize === 32`.

## Relationships
- Imports `deriveSubkey` from `@infrastructure/security/subkey`, which resolves to `src/infrastructure/security/subkey.ts` and is the only unit under test.
- The tests use `.export()` (returning a `Buffer`, compared via `.toString('hex')` and `.equals`), `.type` and `.symmetricKeySize` on the returned value. These are the Node `KeyObject` API.

## Notes
- The RFC vector's IKM is passed as a string of `\v` characters, so each byte is the ASCII control character U+000B.
- Each caching or separation test uses its own root string (e.g. `cached-root`, `size-root`). This keeps the tests independent of the cache's contents.
