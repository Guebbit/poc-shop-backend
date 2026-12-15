---
source: src/modules/account/tests/unit/corpus-digest.test.ts
source_sha256: 67df986ab6120a992891d367374317aa8a9d40118de66a56c08777810f08ab65
context_sha256: 0c97bc7e1dfd4f23640a0bdf08ca232a66b4eac7b46430d0faa1a9d01c2af339
generated_at: 2026-12-14T11:58:06.859642+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/corpus-digest.test.ts

## Purpose
Unit tests for `assertCorpusDigest`, the guard that checks a corpus body's SHA-256 against a pinned digest. The tests show that the check hashes the actual bytes, accepts a match, and refuses altered or empty input.

## Key elements
- `body`: a small `Uint8Array` fixture, the UTF-8 encoding of `'123456\npassword\n'`.
- `digest`: the real SHA-256 hex of `body`, computed with `node:crypto`. It stands in for the digest a manifest would record.
- `describe('assertCorpusDigest')` with three cases:
  - **Accepts matching bytes:** `assertCorpusDigest(body, digest, 'corpus')` does not throw.
  - **Refuses altered bytes:** a body with `!` added (`'123456\npassword!\n'`) throws. The message must match `corpus: SHA-256 is <64 hex>, expected <64 hex>. Refusing the corpus.` So the error names the label and both digests.
  - **Refuses an empty body:** an empty `Uint8Array` throws an error matching `/Refusing the corpus/`.

## Relationships
- Imports `assertCorpusDigest` from `src/modules/account/scripts/corpus-digest.ts`, the only unit under test. The call signature used is `(bytes, expectedDigest, label)`.

## Notes
- The expected digest is computed at test time, not hardcoded, so the happy path depends on the hash of the fixture bytes.
- The empty-body test only asserts the `Refusing the corpus` text. It does not check the digest values in the message.
- The tests use the global `describe`, `it` and `expect`, with no explicit test-framework import.
