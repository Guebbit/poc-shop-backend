---
source: src/infrastructure/config/shared-rules/images.ts
source_sha256: 2d6e74ccf7c67915aeb01c32b35fbbd4062f524f9843400a5c15fb155b4f45cd
context_sha256: f618544957dfde5821e1c9b775cfb10e9fb92d5294521a3fb3c5e28ce31b1ede
generated_at: 2026-12-14T10:54:45.352602+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/images.ts

## Purpose
Defines the Zod schema for `shared/rules/images.yaml`. That file lists the accepted image formats, each identified by its leading bytes, along with the version segment that thumbnail paths are filed under. The schema is strict throughout, so an unknown key is rejected as a typo or as behaviour that belongs in code rather than config.

## Key elements
- `imagesSchema` (exported): a strict object with a single top-level `images` key. It holds:
  - `thumbnailVersion`: a string matching `^v[0-9]+$`, used as the version segment of every thumbnail path.
  - `formats`: a non-empty array of `imageFormatSchema`.
- `imageFormatSchema` (internal): one accepted format.
  - `mime`: must match `image/...`.
  - `aliases`: optional, non-empty array of other `image/...` `Content-Type` spellings clients send.
  - `offset` and `bytes`: the main signature. `offset` is an integer ≥ 0, and `bytes` is a non-empty array of integers 0–255.
  - `extension`: lowercase alphanumeric, stored without the dot.
  - `alsoRequires`: optional, non-empty array of extra markers that must also match.
  - `reencodable`: boolean, whether the digest job can re-encode the format.
- `markerSchema` (internal): an `{ offset, bytes }` pair with the same constraints as the main signature. It is used by `alsoRequires`.
- A `.refine` on the `images` object rejects the config when any MIME type or alias appears twice across all formats. The error message is `a MIME type or alias is listed twice`.

## Relationships
- `registry.ts` is a neighbor in `shared-rules`. It presumably registers or consumes this schema, but the file itself doesn't show how.
- `tests/unit/infrastructure/config/ops-rules-schemas.test.ts` is a neighbor that covers the rules schemas, so it likely exercises this one.

## Notes
- The module header says it uses relative imports only, with the reason documented in `load.ts` in the same directory.
- The `thumbnailVersion` regex uses `[0-9]` instead of `\d` on purpose. The pattern is written into the shared JSON schema that "the twin" reads, so the explicit ASCII class is kept, and an eslint disable comment records this.
- The duplicate check uses `message:` even though it is deprecated in zod 4. A comment says moving every refine to `error` is a separate sweep.
- The schema only describes shape and uniqueness. It does not check that the byte signatures are correct.
