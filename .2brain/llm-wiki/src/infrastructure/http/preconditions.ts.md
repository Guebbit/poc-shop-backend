---
source: src/infrastructure/http/preconditions.ts
generated_at: 2026-12-14T11:04:38.674835+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/preconditions.ts

## Purpose
The HTTP side of conditional writes (RFC 9110 §13.1.1). It reads `If-Match` from a write request, opens the precondition scope that the repository checks, and sets the `ETag` on responses. The version and the check itself live in `src/infrastructure/persistence/versioning.ts`. This file knows nothing about row shape.

## Key elements
- `preconditionOf(request, id)` parses `If-Match` into a `Precondition` for one row.
  - It returns `undefined` when the header is absent, so the write is unconditional.
  - `*` becomes `etags: 'any'`.
  - A valid list becomes its tags, with any `W/` prefix kept. A weak tag never matches the strong tag this API sends.
  - A header that fails the syntax check becomes `etags: []`, so the write is refused with 412 instead of running unconditionally.
- `withIfMatch(request, id, work)` runs `work` inside `runWithPrecondition(preconditionOf(...), work)`.
- `setEtag(response, row)` stamps `ETag` as `"<editRevision>.<digest of body>"`.
  - It does nothing if `versionOf(row)` is undefined.
  - It wraps Express's `response.json` method so the header is set when the body is known.
  - The digest is the first 16 characters of the base64url sha256 of `JSON.stringify(body)`.
  - Express then answers `If-None-Match` itself, and a match on the whole tag gives a 304.
- `keepEtag(response)` marks a response's `ETag` as one this API made. It is used by `setEtag`, and for idempotent replays that restore the stored tag.
- `answerAsResource(response, row, uri)` is for write answers such as create, restore and action. It calls `setEtag` and, for non-GET/HEAD methods, sets `Content-Location` to `uri`. It does nothing for unversioned rows.
- `dropUnownedValidators` is a `RequestHandler`. For non-GET/HEAD requests it wraps `response.writeHead`.
  - PUT answers lose both `ETag` and `Last-Modified`.
  - Other writes keep `ETag` only if the response was marked by `setEtag` or `keepEtag`. This removes Express's own byte-hash tag.

## Relationships
- It imports `etagOf`, `runWithPrecondition`, `versionOf` and `Precondition` from `src/infrastructure/persistence/versioning.ts`. That file owns the version format and the comparison.
- `src/infrastructure/http/middlewares/idempotency.ts` is a neighbor, and the code describes an idempotent replay as restoring the first answer's tag, which is what `keepEtag` is for.
- The controller files listed as neighbors sit next to this file in the graph: `src/infrastructure/surfaces/create-item-controller.ts`, `create-update-controller.ts`, `create-delete-controller.ts` and `create-restore-controller.ts` in the same directory, plus the account, cart, delivery and locales module controllers. They are the likely callers of `withIfMatch`, `setEtag` and `answerAsResource`. The file content does not show which controller calls which helper.
- `src/app/security.ts` and `scripts/docs/generate-role-matrix.ts` are also graph neighbors. Nothing in this file shows how they interact with it.

## Notes
- `setEtag` is installed after the Redis cache's `json` wrapper, so it runs first and the cache stores the tag.
- A read's 304 compares the whole tag, and the digest changes with the body (price, language, the caller's `actions`). A write's `If-Match` compares only the edit part, as described in `src/infrastructure/persistence/versioning.ts`.
- The digest assumes Express's `json spaces`, `replacer` and `escape` settings are unset in `src`, so `JSON.stringify` matches the bytes sent.
- `dropUnownedValidators` hand-wraps `writeHead` because `on-headers` is not a dependency. It must wrap `writeHead` to catch Express's content tag, which `res.send` sets just before the head is written.
- An `If-Match` on a PUT is still honoured on the way in. Only the answer loses its validators.
