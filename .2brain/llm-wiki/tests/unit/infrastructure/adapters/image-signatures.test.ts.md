---
source: tests/unit/infrastructure/adapters/image-signatures.test.ts
source_sha256: 7cd4810bc9a2cb1e48294eb4dd35d1a10a496b88934c9df2c4062da8767fa53c
context_sha256: ff8255eb16915c88a62f7823552316d90311c8d8e3e72bd1194c0fc1f5746316
generated_at: 2026-12-14T16:13:31.172731+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/image-signatures.test.ts

## Purpose
Unit tests for content-based image identification in `@infrastructure/adapters/image-signatures`. The module decides what a file is from its bytes rather than from the client-supplied `Content-Type` or extension, which an uploader can forge. The tests concentrate on cases where the claim and the bytes disagree: a disguised payload, and a mislabelled real image.

## Key elements
- **`PNG`, `JPEG`, `WEBP` buffers**: minimal header-only fixtures, just enough for the signature check.
- **`mockReadLengths` and the `jest.mock('node:fs/promises')` factory**: wraps `open` so each file handle's `read` records its `length` argument. This lets a test assert how many bytes were read. The variable is `mock`-prefixed so Jest's hoisting permits the reference.
- **`describe('identifyImage')`** (in-memory buffers):
  - Identifies PNG, JPEG and WebP and returns the matching MIME type.
  - Expects no identification (`toBeUndefined`) for HTML, SVG with script, PHP, shell script, plain text, and a script with `WEBP` at offset 8 but no `RIFF` at offset 0.
  - Rejects a WAV file that has the `RIFF` container magic.
  - Handles buffers of 0, 1, 2, 3 and 7 bytes without matching.
  - Rejects a PNG header with one corrupted byte.
  - Pins that valid image bytes with trailing data appended are still identified as an image.
- **`describe('identifyImageFile')`** (real temp files under a `mkdtemp` directory, removed in `afterAll`):
  - Identifies a real PNG on disk.
  - Ignores the file extension; a `.png` file containing a script resolves to no identification (`toBeUndefined`).
  - For a missing file, resolves to no identification instead of throwing.
  - For an empty file, resolves to no identification.
  - Reads only the header: for a PNG plus 20 MB of padding, it asserts exactly one `read` of at most 64 bytes.
- **`describe('ACCEPTED_UPLOAD_MIMETYPES')`**:
  - Contains every type in `ACCEPTED_UPLOAD_TYPES`.
  - Also contains the `image/jpg` alias, which is not in the contract list.
  - Has size `ACCEPTED_UPLOAD_TYPES.length + 1`.
  - Checks that every contract type can be identified from a sample buffer.

## Relationships
- Tests `identifyImage`, `identifyImageFile` and `ACCEPTED_UPLOAD_MIMETYPES` from `src/infrastructure/adapters/image-signatures.ts`.
- Imports `ACCEPTED_UPLOAD_TYPES` from `@api/upload-types`, the API contract. The last `describe` checks that the adapter's accepted set agrees with it.

## Notes
- The header-read test counts bytes passed to `read` rather than timing the call. A wall-clock threshold would depend on machine load, while a byte count depends only on the code.
- The trailing-data test documents a limit of the defence: it identifies formats and is not a malware scanner.
- The contract-sync test falls back to an empty buffer for any contract type that has no sample. A new type added to `ACCEPTED_UPLOAD_TYPES` without a sample here, or without a matching signature, makes that test fail.
