---
source: src/modules/locales/tests/unit/translations.test.ts
source_sha256: d4a16b9bd8708ff10b3ca2b286f1cd034149d85406b7343e7d0fcd05808b2de5
context_sha256: 580443921f310eb8dabb75d72c699bb1a5c4da78c9e89145b87c005e3c67b9a5
generated_at: 2026-12-14T12:56:51.034794+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/unit/translations.test.ts

## Purpose
Unit tests for `deriveSourceDigest`, the pure part of the translation write path. The module's other behavior (the `locales`/`translations` collections and the registry) is not covered here. It is tested through Mongo in the module's integration suite, which uses a product as its translatable entity.

## Key elements
- `describe('deriveSourceDigest')` holds four tests on the digest of a source-fields object:
  - **Key order:** `{ title, description }` and `{ description, title }` give the same digest.
  - **Value change:** changing a value (`'Cuccia'` to `'Cuccia grande'`) changes the digest.
  - **Key added:** adding a key changes the digest even when its value is an empty string (`description: ''`).
  - **Determinism:** two calls with identical content, one through a spread copy, give the same digest.

## Relationships
- Imports `deriveSourceDigest` from `src/modules/locales/repository.ts` (`../../repository`). This is the only code under test.

## Notes
- The tests only compare digests with `toBe` and `not.toBe`. They don't assert a digest format or hash algorithm.
- The "key added" case shows that a key with an empty value is not treated the same as an absent key.
