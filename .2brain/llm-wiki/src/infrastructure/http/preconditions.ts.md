---
source: src/infrastructure/http/preconditions.ts
source_sha256: 619d9dbdc0056f3dd4a9cf85100d638db48a2cf5291bd12f092e0583c7cf7a22
context_sha256: 074c762da513893e3d01b38db7338fbbf95a587271b0f7ed9c9baea54cd11f0d
generated_at: 2026-12-15T06:05:03.012808+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/preconditions.ts

## Purpose
The HTTP half of conditional writes (RFC 9110 §13.1.1). It reads `If-Match` off a write request, opens the precondition scope that the repository checks, and puts the `ETag` on the response. It also strips validators from write answers that shouldn't carry them. The version itself and the check live in `src/infrastructure/persistence/versioning.ts`. This file knows nothing about row shape.

## Key elements
- `preconditionOf(request, id)`: turns `If-Match` into a `Precondition` for one row.
  - It returns `undefined` when there is no header, which makes the write unconditional.
  - `*` becomes `'any'`.
  - A list of quoted tags (weak `W/` allowed) becomes that list of tags, kept as sent.
  - A header that fails the syntax check gets an empty tag list, so nothing matches and the write is refused with 412.
- `withIfMatch(request, id, work)`: runs `work` inside `runWithPrecondition(preconditionOf(...))`.
- `setEtag(response, row)`: stamps `ETag` as `"<editRevision>.<digest of body>"`.
  - It does nothing if `versionOf(row)` is undefined.
  - It wraps the response's `json` method, so the header is set when the body is known.
  - The digest is the first 16 characters of the base64url sha256 of `JSON.stringify(body)`.
  - Express keeps this tag and answers `If-None-Match` itself.
- `keepEtag(response)`: marks a response's `ETag` as one this API made. An idempotent replay uses it to restore the stored tag.
- `answerAsResource(response, row, uri)`: for write answers (create, restore, action). It calls `setEtag` and, for non-GET/HEAD methods, sets `Content-Location: uri`. A row with no version is answered untagged.
- `dropUnownedValidators`: an Express middleware that wraps `writeHead` on non-GET/HEAD requests.
  - PUT answers lose `ETag` and `Last-Modified`.
  - Other writes keep `ETag` only if `setEtag` or `keepEtag` marked the response.

## Relationships
- Depends on `src/infrastructure/persistence/versioning.ts` for `runWithPrecondition`, `versionOf`, `etagOf` and the `Precondition` type. A write's `If-Match` compares only the edit-revision part of the tag.
- The `create-*`, `delete`, `restore` and `update` controllers in `src/infrastructure/surfaces/`, and module controllers such as `post-email-change`, `post-checkout` and `post-process-order`, are the neighbors that fit the helpers' contract. They would call `withIfMatch`, `setEtag` and `answerAsResource`. The read controllers (`get-account`, `get-locales`, `get-locale-entries`, `get-entity-translations`) would use `setEtag`. The file's own content does not show which neighbor calls which helper.
- `src/infrastructure/http/middlewares/idempotency.ts` relates through `keepEtag`, which the source documents as the way a replay puts back the first answer's tag.
- `src/app/security.ts` and `scripts/docs/generate-role-matrix.ts` are graph neighbors, but this file shows no direct interaction with them.

## Notes
- `setEtag`'s `json` wrapper is installed after the Redis cache's wrapper, so it runs first and the cache stores the tag.
- The digest assumes `JSON.stringify` matches the wire bytes. This holds because nothing in `src` sets Express's `json spaces`/`replacer`/`escape`.
- `dropUnownedValidators` wraps `writeHead` because Express's own content tag is stamped just before the head is written. It is hand-written because `on-headers` is not a dependency.
- `If-Match` is still honoured on the way in for a PUT. Only the answer loses its validators.
- Weak tags never equal the strong tags this API sends, which matches RFC 9110's strong comparison for `If-Match`.
