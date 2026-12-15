---
source: src/infrastructure/persistence/versioning.ts
source_sha256: a091ee082a48d75487a40a106b77557963b911616618082f3ac3ea2e5c34849a
context_sha256: dcddfac6a9bf50d0d15228daf1507909043d20ae8dc6b4b7d56ea671af79428c
generated_at: 2026-12-14T11:14:09.556525+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/versioning.ts

## Purpose
Defines the version of a stored row and the `If-Match` write precondition that reads it. The version is `editRevision`, the integer counter that `./revision-plugin` bumps with an atomic `$inc` on every edit. `GET` responses carry an `ETag` of the form `"<editRevision>.<digest>"`. On `PUT` or `DELETE`, a controller opens a precondition scope. The repository's `save` and `deleteOne` then compare only the edit part of the tag and fence the write, so a stale write fails with 412.

## Key elements
- `Precondition`: `{ id, etags }`. `etags` is a list of quoted tags, or `'any'` for `If-Match: *`.
- `PreconditionFailedError`: thrown when the `If-Match` no longer describes the stored row. The database-error interpreter turns it into a 412.
- `runWithPrecondition(precondition, work)`: runs `work` inside an `AsyncLocalStorage` scope. With no precondition it runs `work` untouched.
- `rearmPrecondition()`: marks the open precondition as unconsumed again. It is called at the start of transactional work, so a retry by `withTransaction` is checked again.
- `versionOf(row)`: reads `editRevision` from a hydrated document, a lean row or a carried wire object. It returns `undefined` if there is no integer version.
- `carryVersion(source, shaped)`: copies a row's version onto a presenter-built object via a `WeakMap`, so the `ETag` can still be derived after reshaping.
- `etagOf(version, digest)`: builds the quoted strong tag `"<version>.<digest>"`.
- `versionOfTag(tag)`: parses the edit part from a tag. It returns `undefined` for weak or foreign tags.
- `fencedSave(document, write, key?)`: checks a `save()` against the precondition, then fences it. `key` defaults to `_id`.
- `preconditionFilter(key, path)`: builds the `{ [path]: { $in: [...] } }` filter that fences query updates such as `updateOne`. It returns `{}` when there is no precondition or the precondition is `*`.
- `checkedDelete(document, write)`: the same check and fence for a document `deleteOne()`. It also throws if `deletedCount` is `0`.
- `isLostRace(error)`: true for Mongoose's `DocumentNotFoundError` or `VersionError`, matched by name.
- `DeleteOutcome`: the `{ deletedCount }` shape that a document delete resolves to.

## Relationships
- Imports `EDIT_REVISION` from `./revision-plugin`, which maintains the counter this file reads and fences on.
- Writes to the database go through `create-repository.ts`, whose `save` and `deleteOne` call into the fences here. The locales repository and services (`entries`, `translations`, `capabilities`) and the account two-factor services are the callers that appear in the neighbor list. I can't tell from this file how each uses it.
- `src/infrastructure/http/preconditions.ts` is the HTTP-side neighbor that deals with the `If-Match` header. This file defines the `Precondition` shape and the scope that a controller opens. `PreconditionFailedError` is mapped to 412 by the database-error interpreter, so no controller spells that out.
- `serialize.ts` and presenters use `carryVersion` and `versionOf` to keep the version on wire objects.
- `two-factor-concurrency.test.ts` covers the concurrent-write behavior.

## Notes
- The scope lives in `AsyncLocalStorage`, so services in the middle never need to know a header existed.
- A precondition is consumed by the first write to the matching row. A second save of the same row in one request is not checked, because its version is one the caller never saw.
- The check compares the version loaded by the service against the caller's tag. The fence adds `$where: { editRevision }` to the write so that a race between the load and the write matches nothing. The fence is removed once the write settles.
- Writes that are not edits (stock mirror, image digest, session tokens, password change, the reaper's warning) pass `timestamps: false`. They therefore don't change the version and don't invalidate an editor's copy. Edits that live outside the row (a role, a translation) bump the version by hand.
- Version `0` also matches a row with no counter, because Mongo's `null` matches a missing field. A header with no parseable version gives an empty `$in`, which matches nothing and so gives a 412.
- Reads compare the whole tag, digest included, and writes compare only the edit part. A sale therefore doesn't refuse an editor's open form.
